const DECISIONS_URL = "https://api.sarvam.ai/v2/systemone";

const QUESTIONS = {
  scam: "Is this a scam, fraud or phishing attempt aimed at the person reading it?",
  secrets: "Does it ask for a password, PIN, OTP, card number or bank details?",
  remoteControl:
    "Does it ask to install or open an app that lets someone else control the computer, such as AnyDesk or TeamViewer?",
  money: "Does it ask the person to pay or send money?",
  pressure: "Does it use threats or urgency to make the person act quickly?",
};

/**
 * Asks Sarvam Prism how likely each risk is, given a description of the screen.
 * Returns a number from 0 to 1 for every question above.
 */
export function judge(description) {
  return decide(description, QUESTIONS);
}

/** Checks for a clear "haan" before Sarthi does anything. Returns true only when Prism is sure. */
export async function saidYes(question, answer) {
  const { yes } = await decide(
    { question, answer },
    {
      yes: "Does the answer clearly say yes to the question, with no correction, doubt or request to wait?",
    },
  );
  return yes >= 0.8;
}

/** Sends yes or no questions to Prism. Returns the chance of "yes" for each one. */
async function decide(state, questions) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const response = await fetch(DECISIONS_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sarvam-prism",
      state,
      questions: Object.fromEntries(
        Object.entries(questions).map(([id, instructions]) => [id, { type: "noul", instructions }]),
      ),
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Sarvam Prism returned ${response.status}: ${await response.text()}`);
  }

  const { answers } = await response.json();
  return Object.fromEntries(Object.keys(questions).map((id) => [id, answers[id].noul]));
}
