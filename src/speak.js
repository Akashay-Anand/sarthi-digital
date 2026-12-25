const TTS_URL = "https://api.sarvam.ai/text-to-speech";

/** Turns text into speech with Sarvam's Bulbul. Returns WAV audio as a Buffer. */
export async function speak(text, languageCode = "hi-IN") {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const response = await fetch(TTS_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      language_code: languageCode,
      model: "bulbul:v4-flash",
      speaker: "shubh_enhi_ads",
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Bulbul returned ${response.status}: ${await response.text()}`);
  }

  const { audios } = await response.json();
  return Buffer.from(audios[0], "base64");
}
