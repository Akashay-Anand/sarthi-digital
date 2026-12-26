import { app, BrowserWindow, ipcMain, screen, session } from "electron";
import { join } from "node:path";
import { converse } from "../src/converse.js";

const WIDTH = 360;
const HEIGHT = 520;
const MARGIN = 24;

const history = [];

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
}

// The API key stays in this process. The window only sends audio and gets the answer back.
ipcMain.handle("sarthi:converse", async (_event, audio) => {
  try {
    const turn = await converse(audio, "question.webm", history);
    return turn ?? { problem: "silence" };
  } catch (error) {
    console.error(error);
    return { problem: "failed" };
  }
});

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
