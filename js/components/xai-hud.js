/* xai-hud.js — 3D Explainable NLP HUD */
(function () {
  "use strict";

  AFRAME.registerComponent("xai-hud", {
    schema: {},

    init: function () {
      const self = this;
      this.panel = document.createElement("a-entity");

      // Background panel
      this.bg = document.createElement("a-plane");
      this.bg.setAttribute("width", 2.6);
      this.bg.setAttribute("height", 3.2);
      this.bg.setAttribute("color", "#071521");
      this.bg.setAttribute("material", "opacity: 0.94; transparent: true");
      this.bg.setAttribute("position", "0 0 0");
      this.panel.appendChild(this.bg);

      // Title
      this.title = document.createElement("a-text");
      this.title.setAttribute("value", "XAI — NLP & REASONING TRACE");
      this.title.setAttribute("color", "#4fc3f7");
      this.title.setAttribute("width", 3);
      this.title.setAttribute("align", "center");
      this.title.setAttribute("position", "0 1.45 0.02");
      this.panel.appendChild(this.title);

      // Body
      this.body = document.createElement("a-text");
      this.body.setAttribute("value", "Awaiting input...");
      this.body.setAttribute("color", "#e3f2fd");
      this.body.setAttribute("width", 2.6);
      this.body.setAttribute("position", "0 1.1 0.02");
      this.body.setAttribute("wrap-count", 60);
      this.panel.appendChild(this.body);

      this.panel.setAttribute("position", "0 0 0");
      this.el.appendChild(this.panel);

      // Listen for inference results
      window.addEventListener("inference:result", function (evt) {
        self.render(evt.detail);
      });
    },

    render: function (result) {
      const { nlp, inference, duplicate } = result;
      const lines = [];

      lines.push("TOKENS:");
      lines.push("  " + nlp.tokens.join(" | "));
      lines.push("");
      lines.push("POS:");
      lines.push("  " + nlp.pos.join(" "));
      lines.push("");
      lines.push("STEMS:");
      lines.push("  " + nlp.stems.join(" | "));
      lines.push("");
      lines.push("SPECIES: " + (nlp.species.join(", ") || "—"));
      lines.push("ENTITIES: " + (nlp.entities.map(e => e.type + (e.value ? "=" + e.value : "")).join(", ") || "—"));
      lines.push("NEGATION: " + (nlp.negation ? "YES" : "no"));
      lines.push("");
      lines.push("FIRED RULES (" + inference.fired.length + "):");
      inference.fired.forEach(r => {
        lines.push("  " + r.id + " [" + r.fuzzy + "] CF=" + r.cf);
      });
      lines.push("");
      lines.push("THREAT: " + inference.threatLevel + " (" + inference.threatScore + ")");
      lines.push("");
      lines.push("ACTIONS:");
      inference.actions.forEach(a => {
        lines.push("  • " + a.action + " CF=" + a.cf + " [" + a.priority + "]");
      });
      if (duplicate && duplicate.duplicate) {
        lines.push("");
        lines.push("⚠ DUPLICATE ALERT — cluster " + duplicate.clusterId +
          " (sim=" + duplicate.similarity.toFixed(2) + ")");
      }

      this.body.setAttribute("value", lines.join("\n"));
    }
  });
})();