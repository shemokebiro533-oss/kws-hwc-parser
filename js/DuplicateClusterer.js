/* DuplicateClusterer.js — Jaccard-based duplicate alert clustering */
(function (global) {
  "use strict";

  class DuplicateClusterer {
    constructor(threshold = 0.65) {
      this.threshold = threshold;
      this.clusters = []; // { id, tokens, raw, count, firstSeen }
    }

    /**
     * Returns { duplicate: bool, clusterId, similarity, cluster }
     */
    check(tokens, raw) {
      for (const c of this.clusters) {
        const sim = global.NLPEngine.jaccard(tokens, c.tokens);
        if (sim >= this.threshold) {
          c.count++;
          c.lastSeen = Date.now();
          return { duplicate: true, clusterId: c.id, similarity: sim, cluster: c };
        }
      }
      const cluster = {
        id: "C" + (this.clusters.length + 1),
        tokens: tokens.slice(),
        raw,
        count: 1,
        firstSeen: Date.now(),
        lastSeen: Date.now()
      };
      this.clusters.push(cluster);
      return { duplicate: false, clusterId: cluster.id, similarity: 0, cluster };
    }

    list() { return this.clusters.slice(); }
    reset() { this.clusters = []; }
  }

  global.DuplicateClusterer = DuplicateClusterer;
})(window);