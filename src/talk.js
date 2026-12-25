import { mkdir, writeFile } from "node:fs/promises";
import { listen } from "./listen.js";
import { speak } from "./speak.js";
import { think } from "./think.js";

// Saaras understands more languages than Bulbul can speak, so the rest get a Hindi reply.
const SPOKEN_LANGUAGES = new Set([
  "bn-IN", "en-IN", "gu-IN", "hi-IN", "kn-IN", "ml-IN",
  "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN",
]);

const filePath = process.argv[2];
if (!filePath) {
  console.error("Add a recording, for example: npm run talk -- question.m4a");
  process.exit(1);
}

const { transcript, languageCode } = await listen(filePath);
if (!transcript.trim()) {
  console.error("I couldn't hear any words in that recording. Please try again.");
  process.exit(1);
}
console.log(`You: ${transcript}`);

const replyLanguage = SPOKEN_LANGUAGES.has(languageCode) ? languageCode : "hi-IN";
const reply = await think(transcript, replyLanguage);
console.log(`Sarthi: ${reply}`);

await mkdir("output", { recursive: true });
await writeFile("output/reply.wav", await speak(reply, replyLanguage));
console.log("Saved output/reply.wav");
