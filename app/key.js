const PROBLEMS = {
  refused: "Sarvam ने यह key नहीं मानी। एक बार जाँच लीजिए। (key not accepted)",
  failed: "अभी जाँच नहीं हो पाई। इंटरनेट देखकर फिर कोशिश कीजिए। (could not check)",
};

const input = document.querySelector("#key");
const save = document.querySelector("#save");
const back = document.querySelector("#back");
const problem = document.querySelector("#problem");

document.querySelector("#key-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  save.disabled = true;
  problem.textContent = "जाँच रही हूँ… (checking)";
  const result = await window.sarthi.saveKey(input.value.trim()); // Sarthi opens when the key works
  if (!result?.problem) return;
  problem.textContent = PROBLEMS[result.problem];
  save.disabled = false;
});

document.querySelector("#get").addEventListener("click", () => window.sarthi.getKey());
back.addEventListener("click", () => window.sarthi.openSarthi());
document.querySelector("#close").addEventListener("click", () => window.close());

back.hidden = !(await window.sarthi.hasKey());
