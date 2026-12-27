const CHAT_URL = "https://api.sarvam.ai/v2/chat/completions";

/** Asks Gemma 4, running on Sarvam, about a picture. `image` is a JPEG as a Buffer. */
export async function see(image, prompt) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gemma4",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${image.toString("base64")}` },
            },
          ],
        },
      ],
      max_tokens: 500,
    }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!response.ok) {
    throw new Error(`Gemma 4 returned ${response.status}: ${await response.text()}`);
  }

  const { choices } = await response.json();
  const answer = choices[0].message.content?.trim();
  if (!answer) {
    throw new Error("Gemma 4 sent an empty reply. Please try again.");
  }
  return answer;
}
