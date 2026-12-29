const hearButton = document.querySelector("#hear");
const hello = document.querySelector("#hello");
const label = hearButton.querySelector("span");
const idleLabel = label.textContent;

hearButton.addEventListener("click", async () => {
  hello.currentTime = 0;
  try {
    await hello.play();
    label.textContent = "Sarthi is speaking";
  } catch {
    label.textContent = "The sound did not play. Try again.";
  }
});
hello.addEventListener("ended", () => {
  label.textContent = idleLabel;
});

// The tagline fills in word by word as it scrolls into view.
const tagline = document.querySelector("#tagline");
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const parts = tagline.textContent.split(/(\s)/).map((part) => {
    if (!part.trim()) return part; // spaces and line breaks stay as they are
    const span = document.createElement("span");
    span.textContent = part;
    span.className = "word";
    return span;
  });
  tagline.replaceChildren(...parts);
  const words = tagline.querySelectorAll(".word");

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      words.forEach((word, index) => {
        word.style.transitionDelay = `${index * 90}ms`;
        word.classList.add("lit");
      });
    },
    { rootMargin: "0px 0px -25% 0px" },
  );
  observer.observe(tagline);

  const rising = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("seen");
        rising.unobserve(target);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  for (const element of document.querySelectorAll("h2, .cards li, .status > div, .sarvam li, .story p, .problem p, details")) {
    element.classList.add("rise");
    rising.observe(element);
  }
}
