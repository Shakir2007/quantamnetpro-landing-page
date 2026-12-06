const downloadButton = document.getElementById("downloadButton");
const toast = document.getElementById("toast");

downloadButton.addEventListener("click", () => {
  toast.textContent = "Download started";
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2600);
});

const observed = document.querySelectorAll(".feature-card, .step, .download-row");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  observed.forEach((element, index) => {
    element.style.opacity = "0";
    element.style.transform = "translateY(14px)";
    element.style.transition = `opacity .55s ease ${index * 50}ms, transform .55s ease ${index * 50}ms`;
    observer.observe(element);
  });

  document.documentElement.classList.add("js-ready");
}

const revealStyle = document.createElement("style");
revealStyle.textContent = ".revealed { opacity: 1 !important; transform: translateY(0) !important; }";
document.head.appendChild(revealStyle);
