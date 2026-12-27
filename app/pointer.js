import { BrowserWindow, screen } from "electron";
import { join } from "node:path";

const GAP = 10; // space between the ring and the thing it marks
const LEAST_MS = 3_000;
const LONGEST_MS = 90_000;

let pointer = null;

/**
 * Draws a red ring around part of a display. Clicks go straight through it.
 * It goes away once the mouse has reached the spot.
 * `box` is in fractions of the display.
 */
export async function showPointer(box, display) {
  hidePointer();
  const { x, y, width, height } = display.bounds;
  const area = {
    x: Math.round(x + box.left * width) - GAP,
    y: Math.round(y + box.top * height) - GAP,
    width: Math.round((box.right - box.left) * width) + GAP * 2,
    height: Math.round((box.bottom - box.top) * height) + GAP * 2,
  };

  const ring = new BrowserWindow({
    ...area,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
  });
  pointer = ring;
  ring.setAlwaysOnTop(true, "screen-saver");
  ring.setIgnoreMouseEvents(true);
  await ring.loadFile(join(import.meta.dirname, "pointer.html"));
  if (pointer !== ring) return;
  ring.showInactive();

  const shownAt = Date.now();
  const timer = setInterval(() => {
    const age = Date.now() - shownAt;
    const mouse = screen.getCursorScreenPoint();
    const reached =
      mouse.x >= area.x && mouse.x <= area.x + area.width && mouse.y >= area.y && mouse.y <= area.y + area.height;
    if ((reached && age > LEAST_MS) || age > LONGEST_MS) hidePointer(ring);
  }, 250);
  ring.on("closed", () => clearInterval(timer));
}

/** Removes the ring. Returns true if there was one. */
export function hidePointer(ring = pointer) {
  if (!ring || ring !== pointer) return false;
  pointer = null;
  ring.destroy();
  return true;
}
