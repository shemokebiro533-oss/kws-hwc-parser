/* InferenceEngine.js — Forward-chaining with CF (MYCIN) + fuzzy threat + conflict resolution */
(function (global) {
  "use strict";

  // MYCIN CF combination
  function combineCF(cf1, cf2) {
    if (cf1 >= 0 && cf2 >= 0) return cf1 + cf2 * (1 - cf1);
    if (cf1 < 0 && cf2 < 0)  return cf1 + cf2 * (1 + cf1);
    return (cf1 + cf2) / (1 - Math.min(Math.abs(cf1), Math.abs(cf2)));
  }

  function fuzzyLevel(score) {
    if (score >= 0.8) return "CRITICAL";
    if (score >= 0.6) return "HIGH";
    if (score >= 0.3) return "MEDIUM";
    return "LOW";
  }

  function matchRule(rule, facts) {
    const cond = rule.if || {};
    for (const key of Object.keys(cond)) {
      const val = cond[key];
      if (key === "species") {
        if (!facts.species.includes(val)) return false;
      } else if (key === "entity") {
        if (!facts.entityTypes.includes(val)) return false;
      } else if (key === "entity2") {
        if (!facts.entityTypes.includes(val)) return false;
      } else if (key === "location") {
        if (!facts.locations.includes(val)) return false;
      } else if (key === "threat_min") {
        if (facts.threat < val) return false;
      } else {
        // generic
        if (facts[key] !== val) return false;
      }
    }
    return true;
  }

  class InferenceEngine {
    constructor(kb) {
      this.kb = kb;
      this.fired = [];
    }

    /**
     * @param {object} nlp - output of NLPEngine.parse
     * @returns {object} inference result
     */
    run(nlp) {
      // Build working memory (facts)
      const entityTypes = nlp.entities.map(e => e.type);
      const locations = nlp.entities.filter(e => e.type === "location").map(e => e.value);
      const facts = {
        species: nlp.species,
        entityTypes,
        locations,
        threat: 0,
        injury: nlp.injury,
        negation: nlp.negation
      };

      // Compute base threat from injury/herd/negation
      let baseThreat = 0.2;
      if (nlp.injury) baseThreat += 0.4;
      if (entityTypes.includes("herd_large")) baseThreat += 0.2;
      if (entityTypes.includes("night_time")) baseThreat += 0.1;
      if (nlp.negation) baseThreat -= 0.15;
      baseThreat = Math.max(0, Math.min(1, baseThreat));
      facts.threat = baseThreat;

      // Forward chaining
      const fired = [];
      const actions = new Map(); // action -> { cf, priority, rules[] }

      let changed = true;
      let iterations = 0;
      while (changed && iterations < 10) {
        changed = false;
        iterations++;
        for (const rule of this.kb.rules) {
          if (!matchRule(rule, facts)) continue;
          const id = rule.id;
          if (fired.find(f => f.id === id)) continue;

          const cf = rule.cf;
          fired.push({ id, if: rule.if, then: rule.then, cf, fuzzy: rule.fuzzy });

          const act = rule.then.action;
          const prev = actions.get(act) || { cf: 0, priority: rule.then.priority, rules: [] };
          const newCF = combineCF(prev.cf, cf);
          actions.set(act, {
            cf: newCF,
            priority: rule.then.priority,
            rules: [...prev.rules, id]
          });

          // Add action as fact (enables chaining)
          if (!entityTypes.includes(act)) entityTypes.push(act);
          changed = true;
        }
      }

      // Conflict resolution: sort actions by (priority weight, CF desc)
      const priorityWeight = { low: 1, medium: 2, high: 3, critical: 4 };
      const sorted = [...actions.entries()]
        .map(([action, meta]) => ({
          action,
          cf: +meta.cf.toFixed(3),
          priority: meta.priority,
          rules: meta.rules,
          fuzzy: fuzzyLevel(meta.cf),
          weight: priorityWeight[meta.priority] || 1
        }))
        .sort((a, b) => (b.weight - a.weight) || (b.cf - a.cf));

      const topThreat = sorted.length ? Math.max(...sorted.map(s => s.cf)) : baseThreat;

      this.fired = fired;
      return {
        facts,
        fired,
        actions: sorted,
        threatScore: +topThreat.toFixed(3),
        threatLevel: fuzzyLevel(topThreat)
      };
    }
  }

  global.InferenceEngine = InferenceEngine;
  global.combineCF = combineCF;
  global.fuzzyLevel = fuzzyLevel;
})(window);