import { app, safeStorage } from "electron";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Encrypted by Windows for the signed-in user, so copying the file elsewhere is no use.
const keyFile = () => join(app.getPath("userData"), "sarvam-key.bin");

/** Returns the saved key, or null when there is none that can be read. */
export async function loadKey() {
  try {
    const { result } = await safeStorage.decryptStringAsync(await readFile(keyFile()));
    return result;
  } catch {
    return null;
  }
}

/** Saves the key for next time. Never writes it down unencrypted. */
export async function saveKey(key) {
  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    console.error("Can't encrypt the key on this computer, so it is kept only until Sarthi closes.");
    return;
  }
  await mkdir(app.getPath("userData"), { recursive: true });
  await writeFile(keyFile(), await safeStorage.encryptStringAsync(key));
}
