/* main.js — Bootstraps KB, scene furniture, input handlers */
(function () {
  "use strict";

  let KB = null;
  let engine = null;
  const clusterer = new DuplicateClusterer(0.65);

  // ---------- Load KB ----------
  fetch("data/kb.json")
    .then(r => r.json())
    .then(data => {
      KB = data;
      engine = new InferenceEngine(KB);
      console.log("[KWS] KB loaded:", KB.rules.length, "rules");
      buildSceneFurniture();
      wireInput();
    })
    .catch(err => {
      console.error("[KWS] KB load failed:", err);
      alert("Failed to load data/kb.json — run via a local HTTP server (e.g. `npx serve`).");
    });

  // ---------- Scene furniture: fences, outposts, ridges ----------
  function buildSceneFurniture() {
    const fences = document.getElementById("fences");
    const outposts = document.getElementById("outposts");
    const ridges = document.getElementById("ridges");

    // Fence perimeters (rectangular segments)
    const fencePts = [
      { x: -8, z: -4, w: 6, d: 0.1 },
      { x:  6, z: -4, w: 4, d: 0.1 },
      { x: -2, z: -10, w: 10, d: 0.1 },
      { x: -8, z: -4, w: 0.1, d: 6 },
      { x:  8, z: -4, w: 0.1, d: 6 }
    ];
    fencePts.forEach(p => {
      const f = document.createElement("a-box");
      f.setAttribute("position", `${p.x} 0.15 ${p.z}`);
      f.setAttribute("width", p.w);
      f.setAttribute("height", 0.3);
      f.setAttribute("depth", p.d);
      f.setAttribute("color", "#b0bec5");
      f.setAttribute("material", "emissive: #455a64; emissiveIntensity: 0.3");
      fences.appendChild(f);
    });

    // Outposts
    const outpostData = [
      { name: "TSAVO OUTPOST",    x: -8, z: 0 },
      { name: "LAIKIPIA OUTPOST", x:  8, z: 0 },
      { name: "NYERI OUTPOST",    x:  0, z: 4 }
    ];
    outpostData.forEach(o => {
      const base = document.createElement("a-cylinder");
      base.setAttribute("position", `${o.x} 0.5 ${o.z}`);
      base.setAttribute("radius", 0.7);
      base.setAttribute("height", 1.0);
      base.setAttribute("color", "#37474f");
      outposts.appendChild(base);

      const roof = document.createElement("a-cone");
      roof.setAttribute("position", `${o.x} 1.3 ${o.z}`);
      roof.setAttribute("radius-bottom", 0.9);
      roof.setAttribute("radius-top", 0.05);
      roof.setAttribute("height", 0.7);
      roof.setAttribute("color", "#4fc3f7");
      outposts.appendChild(roof);

      const lbl = document.createElement("a-text");
      lbl.setAttribute("value", o.name);
      lbl.setAttribute("align", "center");
      lbl.setAttribute("color", "#e3f2fd");
      lbl.setAttribute("width", 3);
      lbl.setAttribute("position", `${o.x} 2.0 ${o.z}`);
      outposts.appendChild(lbl);
    });

    // Topographical ridges (decorative)
    for (let i = 0; i < 6; i++) {
      const ridge = document.createElement("a-box");
      ridge.setAttribute("position", `${-10 + i * 4} 0.02 ${-14}`);
      ridge.setAttribute("width", 3);
      ridge.setAttribute("height", 0.04);
      ridge.setAttribute("depth", 8);
      ridge.setAttribute("color", "#2e4a34");
      ridge.setAttribute("material", "opacity: 0.6; transparent: true");
      ridges.appendChild(ridge);
    }

    // Attach spawner + dispatcher components
    document.getElementById("threats").setAttribute("wildlife-spawner", "");
    document.getElementById("dispatches").setAttribute("dispatch-animator", "");
  }

  // ---------- Input wiring ----------
  function wireInput() {
    const input = document.getElementById("sms-input");
    const btn = document.getElementById("parse-btn");
    const status = document.querySelector("#kiosk-status");

    const run = () => {
      const text = input.value.trim();
      if (!text) return;

      const nlp = NLPEngine.parse(text);
      const inference = engine.run(nlp);
      const duplicate = clusterer.check(nlp.tokens, text);

      // Update kiosk status text
      if (status) {
        status.setAttribute("value",
          inference.threatLevel + " • " +
          (inference.actions[0] ? inference.actions[0].action : "monitor"));
      }

      // Broadcast result
      window.dispatchEvent(new CustomEvent("inference:result", {
        detail: { nlp, inference, duplicate }
      }));

      console.log("[KWS] NLP:", nlp);
      console.log("[KWS] Inference:", inference);
      console.log("[KWS] Duplicate:", duplicate);
    };

    btn.addEventListener("click", run);
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(); } });

    // Sample chips
    document.querySelectorAll("#samples span").forEach(s => {
      s.addEventListener("click", () => { input.value = s.dataset.sample; run(); });
    });
  }
})();