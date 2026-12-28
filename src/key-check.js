import { fromHindi } from "./translate.js";

/**
 * Tries the key in SARVAM_API_KEY with one tiny request.
 * Returns false when Sarvam refuses the key, and throws when it can't be checked.
 */
export async function keyWorks() {
  try {
    await fromHindi("नमस्ते", "en-IN");
    return true;
  } catch (error) {
    if (/returned 40[13]:/.test(error.message)) return false;
    throw error;
  }
}
