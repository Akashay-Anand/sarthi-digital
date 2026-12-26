const TRANSLATE_URL = "https://api.sarvam.ai/translate";

/** Puts one of Sarthi's Hindi lines into the user's language with Sarvam's Mayura. */
export async function fromHindi(text, languageCode) {
  if (languageCode === "hi-IN") return text;

  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const response = await fetch(TRANSLATE_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: text,
      source_language_code: "hi-IN",
      target_language_code: languageCode,
      model: "mayura:v1",
      mode: "modern-colloquial",
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Mayura returned ${response.status}: ${await response.text()}`);
  }

  const { translated_text: translated } = await response.json();
  return translated;
}
