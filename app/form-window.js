import { BrowserWindow } from "electron";
import { join } from "node:path";

const FORM = join(import.meta.dirname, "..", "demo", "pension-form.html");

/** Opens the practice form in its own window, away from Sarthi's corner. */
export async function openForm(workArea) {
  const window = new BrowserWindow({
    x: workArea.x + 24,
    y: workArea.y + 24,
    width: Math.min(760, workArea.width - 440),
    height: workArea.height - 48,
    title: "Form",
    autoHideMenuBar: true,
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  await window.loadFile(FORM);
  return window;
}

/** Lists what the form asks for. Fields the user must type themselves are marked private. */
export function readFields(window) {
  return window.webContents.executeJavaScript(`(() => {
    const secret = /password|otp|pin|aadhaar|account|card|cvv|captcha/i;
    return [...document.querySelectorAll("label")].map((label) => {
      const input = label.querySelector("input, select");
      return {
        name: input.name,
        label: label.firstChild.textContent.trim(),
        say: label.dataset.say, // what Sarthi asks for, before "बताइए"
        type: input.type,
        options: [...(input.options ?? [])].map(({ value }) => value).filter(Boolean),
        min: input.min,
        max: input.max,
        pattern: input.pattern,
        maxLength: input.maxLength,
        private: "private" in label.dataset || input.type === "password" || secret.test(input.name),
      };
    });
  })()`);
}

/** Types the agreed answers in, one field at a time so the user can follow. Never submits. */
export function fillForm(window, answers) {
  return window.webContents.executeJavaScript(`(async (answers) => {
    for (const [name, value] of Object.entries(answers)) {
      const input = document.querySelector("form").elements[name];
      input.scrollIntoView({ block: "center" });
      input.value = value;
      input.classList.add("filled");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((done) => setTimeout(done, 350));
    }
  })(${JSON.stringify(answers)})`);
}
