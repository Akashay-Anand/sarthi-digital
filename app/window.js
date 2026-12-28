const MIN_HOLD_MS = 400;
const MAX_HOLD_MS = 28_000; // Saaras accepts up to 30 seconds

const STATUS = {
  ready: "दबाकर बोलिए (hold to talk)",
  listening: "सुन रही हूँ… (listening)",
  thinking: "सोच रही हूँ… (thinking)",
  checking: "स्क्रीन देख रही हूँ… (checking)",
  reading: "चिट्ठी पढ़ रही हूँ… (reading)",
  speaking: "बोल रही हूँ… (speaking)",
};

const PROBLEMS = {
  short: "बटन को दबाकर रखिए, बोलिए, फिर छोड़िए।",
  silence: "मुझे कुछ सुनाई नहीं दिया। एक बार फिर बोलिए।",
  nothing: "स्क्रीन पर कोई मैसेज नहीं दिखा। मैसेज खोलकर फिर कोशिश कीजिए।",
  unreadable: "यह चिट्ठी मुझसे पढ़ी नहीं गई। अच्छी रोशनी में साफ़ फ़ोटो लेकर फिर कोशिश कीजिए।",
  formClosed: "फ़ॉर्म बंद हो गया है। फिर से शुरू करने के लिए नीचे का बटन दबाइए।",
  guideStopped: "ठीक है, रुक गई। फिर से पूछने के लिए नीचे का बटन दबाइए।",
  failed: "अभी जवाब नहीं मिल पाया। थोड़ी देर बाद फिर कोशिश कीजिए।",
  microphone: "माइक नहीं चल रहा है। कृपया माइक चालू कीजिए।",
};

const talkButton = document.querySelector("#talk");
const checkButton = document.querySelector("#check");
const formButton = document.querySelector("#form");
const letterButton = document.querySelector("#letter");
const guideButton = document.querySelector("#guide");
const heard = document.querySelector("#heard");
const reply = document.querySelector("#reply");
const status = document.querySelector("#status");

let holding = false;
let recorder = null;
let player = null;
let mode = null; // "form" or "guide" while one is on, and then the mic answers it
let turnNumber = 0; // goes up with each turn and each alarm, so a late answer can't cover a warning
let alarmTurn = 0;

function setState(state) {
  document.body.dataset.state = state;
  status.textContent = STATUS[state];
  talkButton.disabled = ["thinking", "checking", "reading"].includes(state);
  checkButton.disabled = talkButton.disabled || state === "listening";
  formButton.disabled = checkButton.disabled;
  letterButton.disabled = checkButton.disabled;
  guideButton.disabled = checkButton.disabled;
}

function showProblem(problem) {
  delete document.body.dataset.verdict;
  heard.hidden = true;
  reply.textContent = PROBLEMS[problem];
  setState("ready");
}

async function startListening() {
  if (holding || recorder || talkButton.disabled) return;
  holding = true;
  player?.pause();

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    holding = false;
    showProblem("microphone");
    return;
  }

  const thisTurn = ++turnNumber;
  const chunks = [];
  const startedAt = performance.now();
  recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
  const limit = setTimeout(stopListening, MAX_HOLD_MS);

  recorder.ondataavailable = (event) => chunks.push(event.data);
  recorder.onstop = () => {
    clearTimeout(limit);
    stream.getTracks().forEach((track) => track.stop());
    recorder = null;
    if (thisTurn !== turnNumber) return;
    if (performance.now() - startedAt < MIN_HOLD_MS) {
      showProblem("short");
    } else {
      answer(new Blob(chunks), thisTurn);
    }
  };

  recorder.start();
  setState("listening");
  if (!holding) stopListening(); // released while the microphone was still opening
}

function stopListening() {
  holding = false;
  if (recorder?.state === "recording") recorder.stop();
}

async function answer(recording, thisTurn) {
  setState(mode === "guide" ? "checking" : "thinking");
  const audio = new Uint8Array(await recording.arrayBuffer());
  const { answerForm, answerGuide, converse } = window.sarthi;
  const turn = await ({ form: answerForm, guide: answerGuide }[mode] ?? converse)(audio);
  if (turn.done || turn.problem === "formClosed" || turn.problem === "guideStopped") setMode(null);
  if (thisTurn !== turnNumber) return;
  if (turn.problem) {
    showProblem(turn.problem);
    return;
  }

  delete document.body.dataset.verdict;
  if (turn.verdict) document.body.dataset.verdict = turn.verdict;
  heard.textContent = `आपने कहा: ${turn.transcript}`;
  heard.hidden = false;
  reply.textContent = turn.reply;
  await play(turn.speech);
}

async function checkScreen() {
  checkButton.blur(); // so the space bar goes back to talking
  player?.pause();
  const thisTurn = ++turnNumber;
  setState("checking");
  const result = await window.sarthi.checkScreen();
  if (thisTurn !== turnNumber) return;
  if (result.problem) {
    showProblem(result.problem);
    return;
  }

  document.body.dataset.verdict = result.verdict;
  heard.hidden = true;
  reply.textContent = result.reply;
  await play(result.speech);
}

async function readLetter() {
  letterButton.blur();
  player?.pause();
  const thisTurn = ++turnNumber;
  setState("reading");
  const picked = await window.sarthi.pickLetter();
  if (thisTurn !== turnNumber) return;
  if (!picked) {
    setState("ready");
    return;
  }

  delete document.body.dataset.verdict;
  heard.hidden = true;
  reply.textContent = "चिट्ठी पढ़ रही हूँ। इसमें थोड़ा समय लगेगा।";
  const result = await window.sarthi.readLetter();
  if (thisTurn !== turnNumber) return;
  if (result.problem) {
    showProblem(result.problem);
    return;
  }

  if (result.verdict) document.body.dataset.verdict = result.verdict;
  reply.textContent = result.reply;
  await play(result.speech);
}

function setMode(next) {
  mode = next;
  setLabel(formButton, mode === "form" ? ["फ़ॉर्म बंद कीजिए", "stop the form"] : ["फ़ॉर्म भरिए", "fill a form"]);
  setLabel(guideButton, mode === "guide" ? ["अब रुकिए", "stop showing"] : ["कहाँ दबाऊँ?", "show me where"]);
}

function setLabel(button, [hindi, english]) {
  button.firstChild.data = hindi;
  button.lastElementChild.textContent = english;
}

async function toggleForm() {
  formButton.blur();
  if (mode === "form") {
    await window.sarthi.closeForm();
    stopMode("formClosed");
  } else {
    startMode("form", window.sarthi.openForm);
  }
}

async function toggleGuide() {
  guideButton.blur();
  if (mode === "guide") {
    await window.sarthi.stopGuide();
    stopMode("guideStopped");
  } else {
    startMode("guide", window.sarthi.startGuide);
  }
}

function stopMode(message) {
  player?.pause();
  setMode(null);
  showProblem(message);
}

async function startMode(next, start) {
  player?.pause();
  const thisTurn = ++turnNumber;
  setState("thinking");
  const result = await start();
  setMode(result.problem ? null : next);
  if (thisTurn !== turnNumber) return;
  if (result.problem) {
    showProblem(result.problem);
    return;
  }
  delete document.body.dataset.verdict;
  heard.hidden = true;
  reply.textContent = result.reply;
  await play(result.speech);
}

/** A warning interrupts whatever Sarthi was doing. It arrives as text first, then with the voice. */
function showAlarm(alarm) {
  if (alarm.speech && turnNumber !== alarmTurn) return; // the user is already asking about it
  alarmTurn = ++turnNumber;
  player?.pause();
  stopListening();
  document.body.dataset.verdict = "scam";
  heard.hidden = true;
  reply.textContent = alarm.reply;
  if (alarm.speech) play(alarm.speech);
  else setState("ready");
}

async function play(speech) {
  const url = URL.createObjectURL(new Blob([speech], { type: "audio/wav" }));
  const audio = new Audio(url);
  player = audio;

  const finish = () => {
    URL.revokeObjectURL(url);
    if (player !== audio) return;
    player = null;
    if (!recorder) setState("ready");
  };
  audio.onended = finish;
  audio.onerror = finish;

  setState("speaking");
  await audio.play().catch(finish);
}

talkButton.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  talkButton.setPointerCapture(event.pointerId);
  startListening();
});
talkButton.addEventListener("pointerup", stopListening);
talkButton.addEventListener("pointercancel", stopListening);

// The space bar works like the button.
window.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || ["close", "change-key", "check", "form", "letter", "guide"].includes(event.target.id)) return;
  event.preventDefault();
  if (!event.repeat) startListening();
});
window.addEventListener("keyup", (event) => {
  if (event.code === "Space") stopListening();
});
window.addEventListener("blur", stopListening);

checkButton.addEventListener("click", checkScreen);
formButton.addEventListener("click", toggleForm);
letterButton.addEventListener("click", readLetter);
guideButton.addEventListener("click", toggleGuide);
window.sarthi.onAlarm(showAlarm);
document.querySelector("#change-key").addEventListener("click", () => window.sarthi.changeKey());
document.querySelector("#close").addEventListener("click", () => window.close());

setState("ready");
