import { app, BrowserWindow, desktopCapturer, dialog, ipcMain, nativeImage, screen, session, shell } from "electron";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { checkScreen } from "../src/check-screen.js";
import { converse, remember } from "../src/converse.js";
import { explainLetter } from "../src/explain-letter.js";
import { createFormTalk } from "../src/form-talk.js";
import { createGuide } from "../src/guide.js";
import { alarmText, findRemoteAppNearBank } from "../src/guard.js";
import { DOCUMENT_EXTENSIONS } from "../src/read-document.js";
import { keyWorks } from "../src/key-check.js";
import { speak } from "../src/speak.js";
import { fromHindi } from "../src/translate.js";
import { fillForm, openForm, readFields } from "./form-window.js";
import { loadKey, saveKey } from "./key-store.js";
import { hidePointer, showPointer } from "./pointer.js";

const WIDTH = 360;
const HEIGHT = 640;
const MARGIN = 24;
const MAX_SCREENSHOT_WIDTH = 1600;
const GUARD_EVERY_MS = 4_000;
const SARVAM_DASHBOARD = "https://dashboard.sarvam.ai";

const history = [];
let languageCode = null; // follows the language the user last spoke
let guide = null; // the "show me where" conversation, while it is on
let alarms = 0;
let letterPath = null; // the letter the user picked last
let form = null; // the open form window and its conversation

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const window = new BrowserWindow({
    width: WIDTH,
    height: HEIGHT,
    x: workArea.x + workArea.width - WIDTH - MARGIN,
    y: workArea.y + workArea.height - HEIGHT - MARGIN,
    title: "Sarthi",
    icon: join(import.meta.dirname, "icon.png"),
    frame: false,
    resizable: false,
    maximizable: false,
    alwaysOnTop: true,
    backgroundColor: "#fff1cf",
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs") },
  });
  window.setAlwaysOnTop(true, "floating");
  window.on("closed", () => app.quit());
  return window;
}

// The API key stays in this process. The window only sends audio and gets the answer back.
ipcMain.handle("sarthi:converse", async (_event, audio) => {
  try {
    const turn = await converse(audio, "question.webm", history);
    if (!turn) return { problem: "silence" };
    languageCode = turn.languageCode;
    return turn;
  } catch (error) {
    console.error(error);
    return { problem: "failed" };
  }
});

// Runs only when the user presses the button. The screenshot is never saved.
ipcMain.handle("sarthi:check-screen", async (event) => {
  try {
    const image = await takeScreenshot(BrowserWindow.fromWebContents(event.sender));
    return (await checkScreen(image, languageCode ?? "hi-IN", history)) ?? { problem: "nothing" };
  } catch (error) {
    console.error(error);
    return { problem: "failed" };
  }
});

// The user picks the letter themselves. Sarthi can't look through their files.
ipcMain.handle("sarthi:pick-letter", async (event) => {
  const { filePaths } = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "चिट्ठी की फ़ोटो या PDF चुनिए (choose a letter)",
    properties: ["openFile"],
    filters: [{ name: "Photo or PDF", extensions: DOCUMENT_EXTENSIONS }],
  });
  letterPath = filePaths[0] ?? null;
  return letterPath !== null;
});

ipcMain.handle("sarthi:read-letter", async () => {
  if (!letterPath) return { problem: "unreadable" };
  try {
    return (await explainLetter(letterPath, languageCode ?? "hi-IN", history)) ?? { problem: "unreadable" };
  } catch (error) {
    console.error(error);
    return { problem: "failed" };
  }
});

ipcMain.handle("sarthi:open-form", async (event) => {
  try {
    closeForm();
    guide = null;
    hidePointer();
    const window = await openForm(screen.getPrimaryDisplay().workArea);
    const opened = { window, talk: createFormTalk(await readFields(window), languageCode) };
    window.on("closed", () => {
      if (form === opened) form = null;
    });
    form = opened;
    BrowserWindow.fromWebContents(event.sender).focus(); // so the space bar still talks to Sarthi
    return await opened.talk.start();
  } catch (error) {
    console.error(error);
    closeForm();
    return { problem: "failed" };
  }
});

ipcMain.handle("sarthi:answer-form", async (_event, audio) => {
  const current = form;
  if (!current) return { problem: "formClosed" };
  try {
    const turn = await current.talk.answer(audio);
    if (!turn) return { problem: "silence" };
    if (current !== form) return { problem: "formClosed" };
    if (!turn.fill) return turn;

    await fillForm(current.window, turn.fill);
    form = null; // the form stays open for the user to check and submit
    return { transcript: turn.transcript, reply: turn.reply, speech: turn.speech, done: true };
  } catch (error) {
    console.error(error);
    return { problem: "failed" };
  }
});

ipcMain.handle("sarthi:close-form", closeForm);

ipcMain.handle("sarthi:start-guide", async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  closeForm();
  hidePointer();
  const started = createGuide(() => takeScreenshot(window), languageCode);
  guide = started;
  try {
    return await started.start();
  } catch (error) {
    console.error(error);
    guide = null;
    return { problem: "failed" };
  }
});

ipcMain.handle("sarthi:answer-guide", async (event, audio) => {
  const current = guide;
  if (!current) return { problem: "guideStopped" };
  const alarmsBefore = alarms;
  const display = screen.getDisplayMatching(BrowserWindow.fromWebContents(event.sender).getBounds());
  try {
    const turn = await current.answer(audio);
    if (!turn) return { problem: "silence" };
    languageCode = turn.languageCode;
    if (turn.done) guide = null;
    // Never point at anything once an alarm has gone off.
    if (turn.box && current === guide && alarms === alarmsBefore) await showPointer(turn.box, display);
    return turn;
  } catch (error) {
    console.error(error);
    return { problem: "failed" };
  }
});

ipcMain.handle("sarthi:stop-guide", () => {
  guide = null;
  hidePointer();
});

function closeForm() {
  const window = form?.window;
  form = null;
  window?.destroy();
}

/**
 * Keeps an eye on the names of the open windows, never their contents.
 * The names stay on this computer. It warns once each time the danger appears.
 */
async function keepGuard(window) {
  let warnedAbout = null;
  while (!window.isDestroyed()) {
    try {
      const open = await desktopCapturer.getSources({
        types: ["window"],
        thumbnailSize: { width: 0, height: 0 }, // names only, no pictures
      });
      const appName = findRemoteAppNearBank(open.map(({ name }) => name));
      if (appName && appName !== warnedAbout) raiseAlarm(window, appName);
      warnedAbout = appName;
    } catch (error) {
      console.error(error);
    }
    await sleep(GUARD_EVERY_MS);
  }
}

async function raiseAlarm(window, appName) {
  const text = alarmText(appName);
  alarms += 1;
  hidePointer();
  shell.beep();
  window.showInactive();
  window.webContents.send("sarthi:alarm", { reply: text }); // on screen at once, voice follows

  remember(history, { role: "user", content: `[Safety alarm: ${appName} and a bank page were open together.]` }, text);
  try {
    const language = languageCode ?? "hi-IN";
    const reply = await fromHindi(text, language);
    const speech = await speak(reply, language);
    if (!window.isDestroyed()) window.webContents.send("sarthi:alarm", { reply, speech });
  } catch (error) {
    console.error(error);
  }
}

/** Captures the screen Sarthi is on, with Sarthi's own window blanked out. */
async function takeScreenshot(window) {
  if (hidePointer()) await sleep(200); // let the ring disappear first
  const display = screen.getDisplayMatching(window.getBounds());
  const width = Math.min(display.size.width * display.scaleFactor, MAX_SCREENSHOT_WIDTH);
  const height = (width * display.size.height) / display.size.width;

  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: { width: Math.round(width), height: Math.round(height) },
  });
  const source = sources.find(({ display_id: id }) => id === String(display.id)) ?? sources[0];
  if (!source || source.thumbnail.isEmpty()) {
    throw new Error("Could not take a picture of the screen.");
  }
  return blankOut(source.thumbnail, window.getBounds(), display.bounds).toJPEG(85);
}

function blankOut(image, area, screenArea) {
  const { width, height } = image.getSize();
  const scale = width / screenArea.width;
  const clamp = (value, max) => Math.min(Math.max(Math.round(value * scale), 0), max);
  const left = clamp(area.x - screenArea.x, width);
  const right = clamp(area.x - screenArea.x + area.width, width);
  const top = clamp(area.y - screenArea.y, height);
  const bottom = clamp(area.y - screenArea.y + area.height, height);

  const pixels = image.toBitmap(); // four bytes per pixel
  for (let row = top; row < bottom; row += 1) {
    pixels.fill(0xff, (row * width + left) * 4, (row * width + right) * 4);
  }
  return nativeImage.createFromBitmap(pixels, { width, height });
}

/** Uses the key in .env while developing, or else the one saved on this computer. */
async function findKey() {
  if (!app.isPackaged) {
    try {
      process.loadEnvFile(join(app.getAppPath(), ".env"));
    } catch {
      // No .env file, so Sarthi asks for the key instead.
    }
  }
  process.env.SARVAM_API_KEY ||= (await loadKey()) ?? "";
}

function openPage(window, page) {
  return window.loadFile(join(import.meta.dirname, page));
}

ipcMain.handle("sarthi:has-key", () => Boolean(process.env.SARVAM_API_KEY));

ipcMain.handle("sarthi:save-key", async (event, key) => {
  const previous = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = key;
  try {
    if (await keyWorks()) {
      await saveKey(key);
      await openPage(BrowserWindow.fromWebContents(event.sender), "index.html");
      return {};
    }
    process.env.SARVAM_API_KEY = previous;
    return { problem: "refused" };
  } catch (error) {
    console.error(error);
    process.env.SARVAM_API_KEY = previous;
    return { problem: "failed" };
  }
});

ipcMain.handle("sarthi:get-key", () => shell.openExternal(SARVAM_DASHBOARD));

ipcMain.handle("sarthi:change-key", (event) => {
  closeForm();
  guide = null;
  hidePointer();
  openPage(BrowserWindow.fromWebContents(event.sender), "key.html");
});

ipcMain.handle("sarthi:open-sarthi", (event) => {
  if (process.env.SARVAM_API_KEY) openPage(BrowserWindow.fromWebContents(event.sender), "index.html");
});

// A second double-click brings back the Sarthi that is already open.
if (app.requestSingleInstanceLock()) {
  app.whenReady().then(start);
} else {
  app.quit();
}

async function start() {
  // The microphone is the only permission Sarthi asks for.
  session.defaultSession.setPermissionRequestHandler((_contents, permission, allow, details) => {
    allow(permission === "media" && !details.mediaTypes?.includes("video"));
  });

  await findKey();
  const window = createWindow();
  app.on("second-instance", () => {
    window.restore();
    window.focus();
  });
  await openPage(window, process.env.SARVAM_API_KEY ? "index.html" : "key.html");
  keepGuard(window);
}

app.on("window-all-closed", () => app.quit());
