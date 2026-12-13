/* wildlife-spawner.js — Spawns 3D threat markers at sector/gate/location */
(function () {
  "use strict";

  const LOCATION_POSITIONS = {
    tsavo:    { x: -4,  z: -6 },
    laikipia: { x:  4,  z: -6 },
    nyeri:    { x:  0,  z: -9 }
  };

  const SPECIES_COLORS = {
    elephant: "#9e9e9e",
    lion:     "#ffb300",
    hyena:    "#8d6e63",
    buffalo:  "#5d4037",
    unknown:  "#ef5350"
  };

  AFRAME.registerComponent("wildlife-spawner", {
    init: function () {
      this.container = this.el;
      window.addEventListener("inference:result", (e) => this.spawn(e.detail));
    },

    spawn: function ({ nlp, inference }) {
      // Clear previous markers
      while (this.container.firstChild) this.container.removeChild(this.container.firstChild);

      const speciesList = nlp.species.length ? nlp.species : ["unknown"];
      const locEntity = nlp.entities.find(e => e.type === "location");
      const gateEntity = nlp.entities.find(e => e.type === "gate");
      const sectorEntity = nlp.entities.find(e => e.type === "sector");

      let base = { x: 0, z: -6 };
      if (locEntity && LOCATION_POSITIONS[locEntity.value]) base = LOCATION_POSITIONS[locEntity.value];
      if (gateEntity) base = { x: base.x + 1.5, z: base.z };
      if (sectorEntity) base = { x: base.x - 1.0 + (sectorEntity.value % 3), z: base.z + 0.5 };

      const threat = inference.threatScore;
      const color = SPECIES_COLORS[speciesList[0]] || SPECIES_COLORS.unknown;

      speciesList.forEach((sp, i) => {
        const marker = document.createElement("a-entity");
        marker.setAttribute("position", `${base.x + i * 1.0} 0.6 ${base.z}`);

        // Threat cone/beacon
        const beacon = document.createElement("a-cone");
        beacon.setAttribute("color", color);
        beacon.setAttribute("radius-bottom", 0.5);
        beacon.setAttribute("radius-top", 0.05);
        beacon.setAttribute("height", 1.2);
        beacon.setAttribute("material", "opacity: 0.85; transparent: true");
        marker.appendChild(beacon);

        // Pulsing ring
        const ring = document.createElement("a-ring");
        ring.setAttribute("rotation", "-90 0 0");
        ring.setAttribute("radius-inner", 0.6);
        ring.setAttribute("radius-outer", 0.8);
        ring.setAttribute("color", "#ff5252");
        ring.setAttribute("material", "opacity: 0.7; transparent: true");
        ring.setAttribute("position", "0 -0.5 0");
        ring.setAttribute("animation", "property: scale; from: 1 1 1; to: 1.6 1.6 1.6; dur: 1200; loop: true; dir: alternate");
        marker.appendChild(ring);

        // Label
        const label = document.createElement("a-text");
        label.setAttribute("value", sp.toUpperCase() + " [" + inference.threatLevel + "]");
        label.setAttribute("align", "center");
        label.setAttribute("color", "#ffeb3b");
        label.setAttribute("width", 2);
        label.setAttribute("position", "0 1.0 0");
        marker.appendChild(label);

        this.container.appendChild(marker);
      });
    }
  });
})();