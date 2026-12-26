const DICTATE_URL = "https://api.sarvam.ai/v2/dictate";

/**
 * Picks form answers out of what someone said, using Sarvam's Dictate.
 * `fields` is a list of { name, say, type, options }.
 * Returns the words, the language, and a value for each field they mentioned.
 */
export async function dictateFields(audio, fields, question, languageCode = "auto") {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing. Add it to your .env file.");
  }

  const form = new FormData();
  form.append("file", new Blob([audio], { type: "audio/webm" }), "answer.webm");
  form.append("language_code", languageCode === "od-IN" ? "or-IN" : languageCode);
  form.append("mode", "codemix");
  form.append("output_rules", rulesFor(fields, question));

  const response = await fetch(DICTATE_URL, {
    method: "POST",
    headers: { "api-subscription-key": apiKey },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Dictate returned ${response.status}: ${await response.text()}`);
  }

  const { transcript, language_code: heard, output } = await response.json();
  return {
    transcript: transcript ?? "",
    languageCode: heard === "or-IN" ? "od-IN" : heard,
    values: parseValues(output?.text),
  };
}

function rulesFor(fields, question) {
  const keys = fields.map(({ name, say, type, options }) => {
    let rule = "as they said it, spelled in English letters";
    if (options.length > 0) rule = `exactly one of: ${options.join(", ")}`;
    else if (type === "number" || type === "tel") rule = "digits 0 to 9 only, with number words turned into digits, for example अड़सठ is 68";
    return `- ${name}: string | null. ${say}, ${rule}.`;
  });
  return [
    `The speaker is filling in a form. They were just asked: "${question}"`,
    "Return only a JSON object with these keys:",
    ...keys,
    "Use null for anything they did not clearly say. Never guess.",
    "If they correct themselves, keep only the corrected value.",
  ].join("\n");
}

// The answer is written by a model, so there may be extra text around the JSON.
function parseValues(text = "") {
  try {
    const values = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return values && typeof values === "object" ? values : {};
  } catch {
    return {};
  }
}
