import { listen } from "./listen.js";
import { speak } from "./speak.js";
import { think } from "./think.js";

// Saaras understands more languages than Bulbul can speak, so the rest get a Hindi reply.
export const SPOKEN_LANGUAGES = new Set([
  "bn-IN", "en-IN", "gu-IN", "hi-IN", "kn-IN", "ml-IN",
  "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN",
]);

const MAX_HISTORY = 12;

/**
 * One turn of the conversation: hears the recording, thinks, and speaks the reply.
 * `history` is updated in place, so a later "haan" still makes sense.
 * Returns null when there were no words in the recording.
 */
export async function converse(audio, fileName, history = []) {
  const { transcript, languageCode } = await listen(audio, fileName);
  if (!transcript.trim()) {
    return null;
  }

  const replyLanguage = SPOKEN_LANGUAGES.has(languageCode) ? languageCode : "hi-IN";
  const userMessage = { role: "user", content: transcript };
  const reply = await think([...history, userMessage], replyLanguage);
  const speech = await speak(reply, replyLanguage);

  remember(history, userMessage, reply);
  return { transcript, reply, speech, languageCode: replyLanguage };
}

/** Adds one turn to the conversation and drops the oldest ones. */
export function remember(history, userMessage, reply) {
  history.push(userMessage, { role: "assistant", content: reply });
  history.splice(0, Math.max(0, history.length - MAX_HISTORY));
}
