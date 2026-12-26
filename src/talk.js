import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { converse } from "./converse.js";

const filePath = process.argv[2];
if (!filePath) {
  console.error("Add a recording, for example: npm run talk -- question.m4a");
  process.exit(1);
}

const turn = await converse(await readFile(filePath), basename(filePath));
if (!turn) {
  console.error("I couldn't hear any words in that recording. Please try again.");
  process.exit(1);
}
console.log(`You: ${turn.transcript}`);
console.log(`Sarthi: ${turn.reply}`);

await mkdir("output", { recursive: true });
await writeFile("output/reply.wav", turn.speech);
console.log("Saved output/reply.wav");
