import { mkdir, writeFile } from "node:fs/promises";
import { speak } from "./speak.js";

const audio = await speak("नमस्ते, मैं सारथी हूँ। बताइए, मैं आपकी क्या मदद करूँ?");

await mkdir("output", { recursive: true });
await writeFile("output/hello.wav", audio);
console.log("Saved output/hello.wav");
