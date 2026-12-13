/* NLPEngine.js — Client-side multilingual NLP pipeline (EN/SW/Sheng) */
(function (global) {
  "use strict";

  // ---------- Lexicons ----------
  const STOPWORDS = new Set([
    // English
    "the","a","an","is","are","was","were","to","of","and","or","in","on","at","for","with","near","by","from","that","this","it","as","be","has","have","had",
    // Kiswahili
    "na","ya","wa","kwa","ni","katika","hii","hiyo","huyo","wale","hawa","lakini","au","pia","sana","kabisa","wame","ame","wana","ana",
    // Sheng common
    "do","sasa","buda","ma","jo","wa"
  ]);

  const SPECIES = {
    elephant: ["elephant","elephants","tembo","ndovu","tembo"],
    lion:     ["lion","lions","simba","simba"],
    hyena:    ["hyena","hyenas","fisi","fisi"],
    buffalo:  ["buffalo","buffalos","nyati","mbogo","nyati"]
  };

  const NUMBER_WORDS = {
    "moja":1,"mbili":2,"tatu":3,"nne":4,"tano":5,"sita":6,"saba":7,"nane":8,"tisa":9,"kumi":10,
    "wawili":2,"watatu":3,"wengi":"many","mob":"many","many":"many"
  };

  const INJURY_TERMS = ["injur","jeruhi","amejeruhiwa","kujeruhiwa","wounded","hurt","damage","dead","kufa","wamekufa"];
  const NEGATORS = ["no","not","hakuna","haja","si","without","none"];
  const LOCATIONS = ["tsavo","laikipia","nyeri"];
  const ENTITY_TERMS = {
    fence_breach: ["fence","uzio","breach","vunja","wamevunja","broke"],
    crop_raid:    ["crop","raid","raiding","shamba","mashamba","crops"],
    village_approach: ["village","kijiji","heading","approach","toward","towards"],
    livestock_dead: ["livestock","goat","goats","mbuzi","cow","cows","ng'ombe","dead","kufa","kumea"],
    night_time: ["night","usiku","dark","midnight"]
  };

  // ---------- Utilities ----------
  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^\w\s\u00C0-\u024F]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(text) {
    const norm = normalize(text);
    return norm.length ? norm.split(" ") : [];
  }

  // Porter-lite stemmer + Swahili affix stripping
  function stem(word) {
    let w = word;
    // Swahili prefixes
    for (const p of ["wame","ame","wana","ana","haja","ha","ni","wa","ku"]) {
      if (w.startsWith(p) && w.length > p.length + 2) { w = w.slice(p.length); break; }
    }
    // English-lite suffixes
    for (const s of ["ing","edly","ed","ies","es","s","ly"]) {
      if (w.endsWith(s) && w.length > s.length + 2) { w = w.slice(0, -s.length); break; }
    }
    return w;
  }

  function isStopword(tok) { return STOPWORDS.has(tok); }

  // ---------- POS tagging (rule/lexicon based) ----------
  function posTag(tokens) {
    const tags = [];
    for (const t of tokens) {
      if (/^\d+$/.test(t)) tags.push("CD");                 // number
      else if (NUMBER_WORDS[t] !== undefined) tags.push("CD");
      else if (SPECIES[t] || Object.values(SPECIES).flat().includes(t)) tags.push("NN"); // noun (species)
      else if (INJURY_TERMS.some(x => t.includes(x))) tags.push("JJ");   // adjective (injury)
      else if (NEGATORS.includes(t)) tags.push("NEG");
      else if (LOCATIONS.includes(t)) tags.push("NNP");     // proper noun (location)
      else if (/^gate$/.test(t) || /^sector$/.test(t)) tags.push("NN");
      else if (/^(near|at|in|on|toward|towards|from)$/.test(t)) tags.push("IN");
      else tags.push("NN");
    }
    return tags;
  }

  // ---------- NER ----------
  function extractEntities(text, tokens, stems) {
    const entities = [];
    const species = [];

    // Species
    for (const [sp, variants] of Object.entries(SPECIES)) {
      if (variants.some(v => tokens.includes(v) || stems.includes(stem(v)))) {
        species.push(sp);
      }
    }

    // Herd size
    let herd = null;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (/^\d+$/.test(t)) { herd = parseInt(t, 10); entities.push({ type: "herd", value: herd }); break; }
      if (NUMBER_WORDS[t] !== undefined) {
        const v = NUMBER_WORDS[t];
        entities.push({ type: "herd", value: v });
        herd = v; break;
      }
    }
    if (herd === "many" || (typeof herd === "number" && herd >= 10)) entities.push({ type: "herd_large" });
    else if (typeof herd === "number" && herd <= 3) entities.push({ type: "herd_small" });

    // Locations
    for (const loc of LOCATIONS) if (tokens.includes(loc)) entities.push({ type: "location", value: loc });
    const gateMatch = text.match(/gate\s*([a-z])/i);
    if (gateMatch) entities.push({ type: "gate", value: gateMatch[1].toUpperCase() });
    const sectorMatch = text.match(/sector\s*(\d+)/i);
    if (sectorMatch) entities.push({ type: "sector", value: parseInt(sectorMatch[1], 10) });

    // Entity terms
    for (const [etype, terms] of Object.entries(ENTITY_TERMS)) {
      if (terms.some(term => tokens.includes(term) || stems.includes(stem(term)))) {
        entities.push({ type: etype });
      }
    }

    // Injury + negation window
    let injury = false;
    for (let i = 0; i < tokens.length; i++) {
      if (INJURY_TERMS.some(x => tokens[i].includes(x))) {
        const window = tokens.slice(Math.max(0, i - 3), i);
        const negated = window.some(w => NEGATORS.includes(w));
        if (negated) entities.push({ type: "no_injury" });
        else { injury = true; entities.push({ type: "human_injury" }); }
      }
    }

    // Night time
    if (tokens.includes("night") || tokens.includes("usiku")) entities.push({ type: "night_time" });

    // Deduplicate
    const seen = new Set();
    const uniq = [];
    for (const e of entities) {
      const k = e.type + ":" + (e.value ?? "");
      if (!seen.has(k)) { seen.add(k); uniq.push(e); }
    }

    return { species, entities: uniq, herd, injury };
  }

  // ---------- Negation / valence ----------
  function detectNegation(tokens) {
    return tokens.some(t => NEGATORS.includes(t));
  }

  // ---------- TF-IDF / similarity ----------
  function termFrequency(tokens) {
    const tf = {};
    for (const t of tokens) if (!isStopword(t)) tf[t] = (tf[t] || 0) + 1;
    return tf;
  }

  function jaccard(aTokens, bTokens) {
    const A = new Set(aTokens.filter(t => !isStopword(t)));
    const B = new Set(bTokens.filter(t => !isStopword(t)));
    let inter = 0;
    for (const x of A) if (B.has(x)) inter++;
    const union = A.size + B.size - inter;
    return union === 0 ? 0 : inter / union;
  }

  function cosine(aTokens, bTokens) {
    const tfA = termFrequency(aTokens), tfB = termFrequency(bTokens);
    const keys = new Set([...Object.keys(tfA), ...Object.keys(tfB)]);
    let dot = 0, na = 0, nb = 0;
    for (const k of keys) {
      const x = tfA[k] || 0, y = tfB[k] || 0;
      dot += x * y; na += x * x; nb += y * y;
    }
    return (na && nb) ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
  }

  // ---------- Main Pipeline ----------
  function parse(rawText) {
    const tokens = tokenize(rawText);
    const stems = tokens.map(stem);
    const filtered = tokens.filter(t => !isStopword(t));
    const pos = posTag(tokens);
    const ner = extractEntities(normalize(rawText), tokens, stems);
    const negation = detectNegation(tokens);

    return {
      raw: rawText,
      tokens,
      stems,
      filtered,
      pos,
      species: ner.species,
      entities: ner.entities,
      herd: ner.herd,
      injury: ner.injury,
      negation,
      tf: termFrequency(tokens)
    };
  }

  global.NLPEngine = {
    parse,
    tokenize,
    stem,
    normalize,
    jaccard,
    cosine,
    termFrequency,
    SPECIES,
    ENTITY_TERMS,
    LOCATIONS
  };
})(window);