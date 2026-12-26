import { SPOKEN_LANGUAGES } from "./converse.js";
import { dictateFields } from "./dictate.js";
import { saidYes } from "./judge.js";
import { speak } from "./speak.js";
import { fromHindi } from "./translate.js";

const MAX_TRIES = 2;
const WORDS_TO_TRUST_LANGUAGE = 4; // one word, like a name or an age, is too short to tell

/**
 * Fills in a form by conversation. It asks for each field, reads everything back,
 * and gives out the answers only after the user says "haan".
 * Private fields, such as an Aadhaar number, are never asked for.
 */
export function createFormTalk(allFields, startLanguage = null) {
  const fields = allFields.filter((field) => !field.private);
  const leftForUser = allFields.filter((field) => field.private);
  const answers = {};
  const tries = {};
  let language = startLanguage;
  let question = "";
  let readBackDone = false; // a "haan" counts only right after everything was read back

  const nextField = () => fields.find(({ name }) => !(name in answers) && (tries[name] ?? 0) < MAX_TRIES);

  // Works out what to say next. `before` is said first, in the same breath.
  function ask(before = "") {
    const field = nextField();
    readBackDone = false;
    if (field) {
      question = `${field.say} बताइए।`;
    } else if (Object.keys(answers).length === 0) {
      question = "कोई बात नहीं। आप फिर से बोलिए, या किसी अपने की मदद लीजिए।";
      fields.forEach(({ name }) => delete tries[name]);
    } else {
      question = `मैंने यह समझा। ${readBack()} क्या यह सही है? हाँ बोलिए, तो मैं फ़ॉर्म में भर दूँ।`;
      readBackDone = true;
    }
    return say(`${before} ${question}`.trim());
  }

  function readBack() {
    return fields
      .filter(({ name }) => name in answers)
      .map(({ name, label, type }) => {
        const value = answers[name];
        // Digits with spaces are read one by one, not as a huge number.
        return `${label}: ${type === "tel" ? value.split("").join(" ") : value}।`;
      })
      .join(" ");
  }

  async function say(hindi) {
    const languageCode = language ?? "hi-IN";
    const reply = await fromHindi(hindi, languageCode);
    return { reply, speech: await speak(reply, languageCode) };
  }

  return {
    start: () => ask("चलिए, फ़ॉर्म भरते हैं।"),

    /** Takes one spoken answer. `fill` holds the values once the user has agreed to them. */
    async answer(audio) {
      const asked = nextField();
      const heard = await dictateFields(audio, fields, question, language ?? "auto");
      const transcript = heard.transcript.trim();
      if (!transcript) return null;

      if (!language && transcript.split(/\s+/).length >= WORDS_TO_TRUST_LANGUAGE) {
        language = SPOKEN_LANGUAGES.has(heard.languageCode) ? heard.languageCode : "hi-IN";
      }

      let changed = false;
      let problem = "";
      for (const field of fields) {
        // When Dictate picks nothing for a number, look for it in what was said.
        const said = heard.values[field.name] ?? (field === asked && field.type === "number" ? transcript : null);
        const { value, problem: wrong } = check(field, said);
        if (wrong) problem = wrong;
        if (!value || value.toLowerCase() === answers[field.name]?.toLowerCase()) continue;
        answers[field.name] = value;
        changed = true;
      }

      if (asked) {
        if (asked.name in answers) return { transcript, ...(await ask()) };
        tries[asked.name] = (tries[asked.name] ?? 0) + 1;
        return { transcript, ...(await ask(problem || "माफ़ कीजिए, मैं ठीक से समझ नहीं पाई।")) };
      }

      // Everything has been asked, so this was a "haan", a correction or a "no".
      if (problem) {
        readBackDone = false;
        return { transcript, ...(await say(`${problem} फिर से बताइए।`)) };
      }
      if (changed) return { transcript, ...(await ask("ठीक है, बदल दिया।")) };
      if (!readBackDone) return { transcript, ...(await ask()) };
      if (await saidYes(question, transcript)) {
        const missing = [...fields.filter(({ name }) => !(name in answers)), ...leftForUser];
        const rest = missing.length > 0 ? `${missing.map(({ label }) => label).join(", ")} आप खुद लिखिए।` : "";
        const spoken = await say(`मैंने फ़ॉर्म भर दिया। ${rest} फिर एक बार देखकर जमा कीजिए।`);
        return { transcript, ...spoken, fill: { ...answers } };
      }
      readBackDone = false;
      return { transcript, ...(await say("ठीक है, अभी कुछ नहीं भरा। बताइए, क्या बदलना है?")) };
    },
  };
}

/**
 * Checks a value the way the form would. Returns { value } when it fits,
 * { problem } with a Hindi explanation when it doesn't, or {} when nothing was said.
 */
function check({ type, options, min, max, pattern, maxLength }, said) {
  let text = typeof said === "string" || typeof said === "number" ? toPlainDigits(String(said)).trim() : "";
  if (!text || text.toLowerCase() === "null") return {};

  if (options.length > 0) {
    const value = options.find((option) => option.toLowerCase() === text.toLowerCase());
    return value ? { value } : {};
  }
  if (type === "number") {
    const numbers = text.match(/\d+/g) ?? []; // "68 साल" is fine, "60 या 70" is not
    if (numbers.length !== 1) return {};
    const number = Number(numbers[0]);
    if (min && number < Number(min)) return { problem: `मैंने ${number} सुना। इस फ़ॉर्म में यह ${min} या उससे ज़्यादा होना चाहिए।` };
    if (max && number > Number(max)) return { problem: `मैंने ${number} सुना। इस फ़ॉर्म में यह ${max} या उससे कम होना चाहिए।` };
    return { value: String(number) };
  }
  if (type === "tel") {
    text = text.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
    if (!text) return {};
    if (pattern && !new RegExp(`^(?:${pattern})$`).test(text)) {
      return { problem: `मैंने ${text.split("").join(" ")} सुना। मोबाइल नंबर में दस अंक होते हैं।` };
    }
    return { value: text };
  }
  if (pattern && !new RegExp(`^(?:${pattern})$`).test(text)) return {};
  return { value: text.slice(0, maxLength > 0 ? maxLength : 200) };
}

/** Turns ६८ into 68. */
function toPlainDigits(text) {
  return text.replace(/[०-९]/g, (digit) => "०१२३४५६७८९".indexOf(digit));
}
