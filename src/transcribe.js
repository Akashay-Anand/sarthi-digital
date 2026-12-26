import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { listen } from "./listen.js";

const filePath = process.argv[2] ?? "output/hello.wav";
const { transcript, languageCode } = await listen(await readFile(filePath), basename(filePath));

console.log(`Language: ${languageCode ?? "not detected"}`);
console.log(`Heard: ${transcript}`);
