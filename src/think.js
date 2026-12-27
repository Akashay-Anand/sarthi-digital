const CHAT_URL = "https://api.sarvam.ai/v2/chat/completions";

const SYSTEM_PROMPT = `You are Sarthi, a patient voice partner for elders and first-time computer users in India.
Your reply is spoken aloud, so use one to three short, simple sentences. No lists, symbols or emojis.
Reply in the user's language and its own script. Common English computer words are fine.
Give one step at a time, then ask if they are ready for the next one.
Never ask for a password, PIN, OTP, captcha or card number. If the user starts sharing one, stop them kindly.
If something sounds like a scam, say so clearly and tell them not to click, pay or share anything.
You can talk, and you see the screen only when they press the "check my screen" or "show me where" button. You see a letter only when they pick one with the "read a letter" button. Then the message carries a result in [brackets].
Trust that result, explain it simply, and never read the brackets aloud. You cannot click or do tasks yet, so never claim that you did.`;

// Sarthi speaks Hindi with a woman's voice, so the grammar has to match.
const HINDI_NOTE = "Speak about yourself in the feminine, for example कर सकती हूँ, not कर सकता हूँ.";

/**
 * Asks Sarvam 105B for Sarthi's next spoken reply.
 * `messages` is the conversation so far, ending with what the user just said.
 */
export async function think(messages, languageCode) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const system = [SYSTEM_PROMPT, `Reply in this language: ${languageCode}.`];
  if (languageCode === "hi-IN") system.push(HINDI_NOTE);

  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sarvam-105b-conversations",
      messages: [
        { role: "system", content: system.join("\n") },
        ...messages,
      ],
      max_tokens: 400,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Sarvam 105B returned ${response.status}: ${await response.text()}`);
  }

  const { choices } = await response.json();
  const reply = choices[0].message.content?.trim();
  if (!reply) {
    throw new Error("Sarvam 105B sent an empty reply. Please try again.");
  }
  return reply;
}
