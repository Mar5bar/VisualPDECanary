---
title: Open the VisualPDE Research hub
layout: page
permalink: /research-hub/
sitemap: false
---

We couldn't find the hub, so it probably isn't running. The hub is the VisualPDE Research app, which runs on your own computer.

1. Open **VisualPDE Research**:
   - **Mac:** open it from your Applications folder, or press <kbd>⌘</kbd> <kbd>Space</kbd> and search for it.
   - **Windows:** open it from the Start menu.
   - **Linux:** open it from your applications.
2. Wait for the hub to open in your browser.
3. <span id="retry-step">Go back to your simulation, press **Research**, then **Open in hub**.</span>

<p><button class="btn-primary" id="retry" hidden>Send the model again</button></p>

**Don't have it yet?** [Install it from GitHub](https://github.com/Mar5bar/VisualPDE-Research/blob/main/docs/getting-started.md#install-it){:target="_blank"}, which takes one command. If you installed it a while ago and can't find it, run the same command again to update it.

**Would you rather have a file?** Go back to your simulation, press **Research**, then **Download model**. You can drop the file onto the hub's **New run** page at any time.

<script>
  // The simulation that opened this tab is still waiting to send its model (research_handoff.js).
  if (window.opener) {
    const retry = document.getElementById("retry");
    retry.hidden = false;
    document.getElementById("retry-step").textContent = "Come back to this tab and press the button below.";
    retry.addEventListener("click", () =>
      window.opener.postMessage({ type: "visualpdeResearchRetry" }, location.origin),
    );
  }
</script>
