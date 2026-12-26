const MIN_HOLD_MS = 400;
const MAX_HOLD_MS = 28_000; // Saaras accepts up to 30 seconds

const STATUS = {
  ready: "दबाकर बोलिए (hold to talk)",
  listening: "सुन रहा हूँ… (listening)",
  thinking: "सोच रहा हूँ… (thinking)",
  checking: "स्क्रीन देख रहा हूँ… (checking)",
  speaking: "बोल रहा हूँ… (speaking)",
};

const PROBLEMS = {
  short: "बटन को दबाकर रखिए, बोलिए, फिर छोड़िए।",
  silence: "मुझे कुछ सुनाई नहीं दिया। एक बार फिर बोलिए।",
  nothing: "स्क्रीन पर कोई मैसेज नहीं दिखा। मैसेज खोलकर फिर कोशिश कीजिए।",
  failed: "अभी जवाब नहीं मिल पाया। थोड़ी देर बाद फिर कोशिश कीजिए।",
  microphone: "माइक नहीं चल रहा है। कृपया माइक चालू कीजिए।",
};

const talkButton = document.querySelector("#talk");
const checkButton = document.querySelector("#check");
const heard = document.querySelector("#heard");
const reply = document.querySelector("#reply");
const status = document.querySelector("#status");

let holding = false;
let recorder = null;
let player = null;

function setState(state) {
  document.body.dataset.state = state;
  status.textContent = STATUS[state];
  talkButton.disabled = state === "thinking" || state === "checking";
  checkButton.disabled = talkButton.disabled || state === "listening";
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

  const chunks = [];
  const startedAt = performance.now();
  recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
  const limit = setTimeout(stopListening, MAX_HOLD_MS);

  recorder.ondataavailable = (event) => chunks.push(event.data);
  recorder.onstop = () => {
    clearTimeout(limit);
    stream.getTracks().forEach((track) => track.stop());
    recorder = null;
    if (performance.now() - startedAt < MIN_HOLD_MS) {
      showProblem("short");
    } else {
      answer(new Blob(chunks));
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

async function answer(recording) {
  setState("thinking");
  const turn = await window.sarthi.converse(new Uint8Array(await recording.arrayBuffer()));
  if (turn.problem) {
    showProblem(turn.problem);
    return;
  }

  delete document.body.dataset.verdict;
  heard.textContent = `आपने कहा: ${turn.transcript}`;
  heard.hidden = false;
  reply.textContent = turn.reply;
  await play(turn.speech);
}

async function checkScreen() {
  checkButton.blur(); // so the space bar goes back to talking
  player?.pause();
  setState("checking");
  const result = await window.sarthi.checkScreen();
  if (result.problem) {
    showProblem(result.problem);
    return;
  }

  document.body.dataset.verdict = result.verdict;
  heard.hidden = true;
  reply.textContent = result.reply;
  await play(result.speech);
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
  if (event.code !== "Space" || ["close", "check"].includes(event.target.id)) return;
  event.preventDefault();
  if (!event.repeat) startListening();
});
window.addEventListener("keyup", (event) => {
  if (event.code === "Space") stopListening();
});
window.addEventListener("blur", stopListening);

checkButton.addEventListener("click", checkScreen);
document.querySelector("#close").addEventListener("click", () => window.close());

setState("ready");
