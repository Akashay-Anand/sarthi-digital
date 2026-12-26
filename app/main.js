import { app, BrowserWindow, desktopCapturer, ipcMain, nativeImage, screen, session } from "electron";
import { join } from "node:path";
import { checkScreen } from "../src/check-screen.js";
import { converse } from "../src/converse.js";
import { createFormTalk } from "../src/form-talk.js";
import { fillForm, openForm, readFields } from "./form-window.js";

const WIDTH = 360;
const HEIGHT = 520;
const MARGIN = 24;
const MAX_SCREENSHOT_WIDTH = 1600;

const history = [];
let languageCode = null; // follows the language the user last spoke
let form = null; // the open form window and its conversation

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const window = new BrowserWindow({
    width: WIDTH,
    height: HEIGHT,
    x: workArea.x + workArea.width - WIDTH - MARGIN,
    y: workArea.y + workArea.height - HEIGHT - MARGIN,
    title: "Sarthi",
    frame: false,
    resizable: false,
    maximizable: false,
    alwaysOnTop: true,
    backgroundColor: "#fff4d9",
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs") },
  });
  window.setAlwaysOnTop(true, "floating");
  window.loadFile(join(import.meta.dirname, "index.html"));
  window.on("closed", () => app.quit());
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

ipcMain.handle("sarthi:open-form", async (event) => {
  try {
    closeForm();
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

function closeForm() {
  const window = form?.window;
  form = null;
  window?.destroy();
}

/** Captures the screen Sarthi is on, with Sarthi's own window blanked out. */
async function takeScreenshot(window) {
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

app.whenReady().then(() => {
  try {
    process.loadEnvFile(join(app.getAppPath(), ".env"));
  } catch {
    console.error("No .env file found. Copy .env.example to .env and add your key.");
  }

  // The microphone is the only permission Sarthi asks for.
  session.defaultSession.setPermissionRequestHandler((_contents, permission, allow, details) => {
    allow(permission === "media" && !details.mediaTypes?.includes("video"));
  });

  createWindow();
});

app.on("window-all-closed", () => app.quit());
