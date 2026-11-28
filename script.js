// 1) Reading progress bar
const bar = document.getElementById("progress");
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
}
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
updateProgress();

// 2) Copy button on every code block
document.querySelectorAll("pre").forEach((pre) => {
  const btn = document.createElement("button");
  btn.className = "copy";
  btn.type = "button";
  btn.textContent = "Copy";
  btn.setAttribute("aria-label", "Copy code to clipboard");
  btn.addEventListener("click", async () => {
    const clone = pre.cloneNode(true);
    clone.querySelector(".copy")?.remove();
    const text = clone.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied";
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); btn.textContent = "Copied"; }
      catch { btn.textContent = "Press and hold to copy"; }
      ta.remove();
    }
    setTimeout(() => (btn.textContent = "Copy"), 1600);
  });
  pre.appendChild(btn);
});
