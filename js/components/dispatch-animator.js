/* dispatch-animator.js — Animated patrol unit dispatches */
(function () {
  "use strict";

  const OUTPOSTS = {
    tsavo:    { x: -8, z: 0 },
    laikipia: { x:  8, z: 0 },
    nyeri:    { x:  0, z: 4 }
  };

  const ACTION_COLORS = {
    dispatch_fence_repair:  "#29b6f6",
    dispatch_patrol:        "#66bb6a",
    dispatch_vet:           "#ab47bc",
    dispatch_aerial:        "#ffa726",
    dispatch_emergency_aerial: "#ef5350",
    community_evacuation:   "#ffca28",
    monitor:                "#78909c",
    escalate_urgency:       "#ff7043"
  };

  AFRAME.registerComponent("dispatch-animator", {
    init: function () {
      this.container = this.el;
      window.addEventListener("inference:result", (e) => this.dispatch(e.detail));
    },

    dispatch: function ({ nlp, inference }) {
      while (this.container.firstChild) this.container.removeChild(this.container.firstChild);

      const locEntity = nlp.entities.find(e => e.type === "location");
      const target = locEntity && OUTPOSTS[locEntity.value]
        ? { x: -OUTPOSTS[locEntity.value].x * 0.5, z: OUTPOSTS[locEntity.value].z - 4 }
        : { x: 0, z: -6 };

      inference.actions.slice(0, 3).forEach((act, i) => {
        const origin = OUTPOSTS[locEntity?.value || "tsavo"] || OUTPOSTS.tsavo;
        const color = ACTION_COLORS[act.action] || "#90a4ae";

        const unit = document.createElement("a-entity");
        unit.setAttribute("position", `${origin.x} 0.4 ${origin.z}`);

        const body = document.createElement("a-box");
        body.setAttribute("width", 0.5);
        body.setAttribute("height", 0.4);
        body.setAttribute("depth", 0.8);
        body.setAttribute("color", color);
        unit.appendChild(body);

        const label = document.createElement("a-text");
        label.setAttribute("value", act.action.replace(/_/g, " ").toUpperCase());
        label.setAttribute("color", "#ffffff");
        label.setAttribute("width", 2.2);
        label.setAttribute("align", "center");
        label.setAttribute("position", "0 0.7 0");
        unit.appendChild(label);

        // Animate toward target
        unit.setAttribute("animation__move", {
          property: "position",
          to: `${target.x} 0.4 ${target.z}`,
          dur: 3500,
          easing: "easeInOutQuad",
          loop: false
        });

        this.container.appendChild(unit);
      });
    }
  });
})();