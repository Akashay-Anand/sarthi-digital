import { extname } from "node:path";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const JOBS_URL = "https://api.sarvam.ai/doc-ai/v1/job";
const CHECK_EVERY_MS = 2_000;
const MAX_WAIT_MS = 120_000;

const TYPES = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export const DOCUMENT_EXTENSIONS = Object.keys(TYPES).map((extension) => extension.slice(1));

// What someone needs to know about a letter. ID and account numbers are left out on purpose.
const LETTER = {
  from: "The office, company or person who sent the letter",
  subject: "What the letter is about, in one line",
  message: "The main points of the letter in a few sentences, without any ID, account, card or phone numbers",
  action: "What the reader has to do, and what they have to bring or send",
  deadline: "The last date to do it, written as in the letter",
  consequence: "What happens if the reader does nothing",
  payment: "Any fee or amount the reader has to pay, or that there is no fee",
  contact: "Where to go or whom to contact, with the timings",
};

/**
 * Reads a photo or PDF of a letter with Sarvam's Document AI.
 * Returns the parts of LETTER it found, or null when it could not read the letter.
 */
export async function readDocument(path) {
  const form = new FormData();
  const type = TYPES[extname(path).toLowerCase()];
  form.append("file", new Blob([await readFile(path)], { type }), `letter${extname(path).toLowerCase()}`);
  form.append("language", "hi-IN"); // also right for letters that mix Hindi and English
  form.append("output_format", "json");
  form.append(
    "schema",
    JSON.stringify({
      type: "object",
      properties: Object.fromEntries(
        Object.entries(LETTER).map(([name, description]) => [name, { type: "string", description }]),
      ),
    }),
  );

  const { job_id: jobId } = await request("extract", { method: "POST", body: form });
  if (!(await finished(jobId))) return null;

  const { result } = await request(`${jobId}/results`);
  const found = Object.keys(LETTER).filter((name) => result?.[name]);
  return found.length > 0 ? Object.fromEntries(found.map((name) => [name, result[name]])) : null;
}

/** Waits for the job. Returns false when Document AI could not read the file. */
async function finished(jobId) {
  const giveUpAt = Date.now() + MAX_WAIT_MS;
  while (Date.now() < giveUpAt) {
    await sleep(CHECK_EVERY_MS);
    const { status } = await request(`${jobId}/status`);
    if (["completed", "partially_completed"].includes(status)) return true;
    if (["failed", "rejected"].includes(status)) return false;
  }
  throw new Error("Document AI took too long. Please try again.");
}

async function request(path, options = {}) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const response = await fetch(`${JOBS_URL}/${path}`, {
    ...options,
    headers: { "api-subscription-key": apiKey },
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`Document AI returned ${response.status}: ${await response.text()}`);
  }
  return response.json();
}
