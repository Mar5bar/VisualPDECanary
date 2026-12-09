// Fluid-control catalogue: each card shows a still; clicking it swaps in the live simulation.
// Browsers allow only a handful of WebGL contexts per page, and each simulation keeps a GPU busy,
// so at most one simulation runs at a time: starting another (or scrolling away) stops the last.
(function () {
  let live = null;

  function stop(stage) {
    if (!stage) return;
    const frame = stage.querySelector("iframe");
    if (frame) frame.remove();
    stage.classList.remove("live");
    if (live === stage) live = null;
  }

  function start(stage) {
    if (live === stage) return;
    stop(live);
    const frame = document.createElement("iframe");
    frame.src = "/sim/?preset=" + encodeURIComponent(stage.dataset.preset) + "&story&nomathjax";
    frame.title = stage.dataset.title || "Live simulation";
    frame.setAttribute("allow", "fullscreen");
    stage.appendChild(frame);
    stage.classList.add("live");
    live = stage;
  }

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            for (const e of entries) if (!e.isIntersecting && e.target === live) stop(e.target);
          },
          { threshold: 0.05 },
        )
      : null;

  document.querySelectorAll(".stage[data-preset]").forEach((stage) => {
    stage.addEventListener("click", (ev) => {
      if (ev.target.closest(".stop")) {
        ev.stopPropagation();
        stop(stage);
        return;
      }
      start(stage);
    });
    stage.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        start(stage);
      }
    });
    if (observer) observer.observe(stage);
  });
})();
