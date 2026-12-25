import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";

const STT_URL = "https://api.sarvam.ai/speech-to-text";

const AUDIO_TYPES = {
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
};

/**
 * Turns a recording of up to 30 seconds into text with Sarvam's Saaras.
 * The language is detected, so the user never has to pick one.
 */
export async function listen(filePath) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const type = AUDIO_TYPES[extname(filePath).toLowerCase()];
  if (!type) {
    throw new Error(`Use one of these audio files: ${Object.keys(AUDIO_TYPES).join(", ")}`);
  }

  const form = new FormData();
  form.append("file", new Blob([await readFile(filePath)], { type }), basename(filePath));
  form.append("model", "saaras:v4");
  form.append("mode", "codemix"); // keeps English words in English inside Hindi speech
  form.append("language_code", "unknown");

  const response = await fetch(STT_URL, {
    method: "POST",
    headers: { "api-subscription-key": apiKey },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Saaras returned ${response.status}: ${await response.text()}`);
  }

  const { transcript, language_code: languageCode } = await response.json();
  return { transcript, languageCode };
}
