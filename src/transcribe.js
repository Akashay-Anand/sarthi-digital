import { listen } from "./listen.js";

const filePath = process.argv[2] ?? "output/hello.wav";
const { transcript, languageCode } = await listen(filePath);

console.log(`Language: ${languageCode ?? "not detected"}`);
console.log(`Heard: ${transcript}`);
