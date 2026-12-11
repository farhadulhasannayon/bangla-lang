// Syntax highlighting for Bangla code.
// The word lists are read from banglalang/keywords.py, so there is a single
// source of truth. Works in the browser (window.BanglaHL) and in Node (tests).
(function (root) {
  "use strict";

  const CATEGORY_BN = {
    "control flow": "নিয়ন্ত্রণ",
    "functions and classes": "ফাংশন ও শ্রেণী",
    "logic": "যুক্তি ও মান",
    "modules": "মডিউল",
    "errors": "ত্রুটি সামলানো",
    "built-in functions": "বিল্ট-ইন ফাংশন",
    "exceptions": "ত্রুটির ধরন",
    "methods": "মেথড (ডটের পরে লেখো)",
  };

  const WORD = /[\p{L}_][\p{L}\p{M}\p{N}_]*/uy;
  const NUMBER = /[0-9\u09E6-\u09EF]+(?:\.[0-9\u09E6-\u09EF]+)?/y;
  const DIGIT = /[0-9\u09E6-\u09EF]/;
  const STR_PREFIX = /^(?:[rRfFbBuU]|[fF][rR]|[rR][fF]|[bB][rR]|[rR][bB])$/;

  function parseEntries(chunk, defaultCategory) {
    const entries = [];
    let category = defaultCategory;
    for (const line of chunk.split("\n")) {
      const c = line.match(/^\s*#\s*(.+?)\s*$/);
      if (c) { category = c[1]; continue; }
      const e = line.match(/^\s*"([^"]+)":\s*"([^"]+)"/);
      if (e) entries.push({ category: category, word: e[1], py: e[2] });
    }
    return entries;
  }

  function classOf(entry) {
    if (["True", "False", "None"].indexOf(entry.py) >= 0) return "const";
    if (entry.category === "built-in functions" || entry.py === "__init__") return "builtin";
    if (entry.category === "exceptions") return "exc";
    return "kw";
  }

  // Reads the text of keywords.py
  function parseKeywords(text) {
    const split = text.search(/^METHODS\s*=/m);
    const keywordText = split < 0 ? text : text.slice(0, split);
    const methodText = split < 0 ? "" : text.slice(split);

    const keywords = parseEntries(keywordText, "keywords");
    const methods = parseEntries(methodText, "methods");

    const map = new Map();
    keywords.forEach((e) => map.set(e.word.normalize("NFC"), { cls: classOf(e), py: e.py }));
    const methodSet = new Set(methods.map((e) => e.word.normalize("NFC")));

    const groups = [];
    keywords.concat(methods).forEach((e) => {
      let g = groups[groups.length - 1];
      if (!g || g.category !== e.category) {
        g = { category: e.category, title: CATEGORY_BN[e.category] || e.category, items: [] };
        groups.push(g);
      }
      g.items.push({ word: e.word, py: e.py });
    });
    return { map: map, methods: methodSet, groups: groups };
  }

  function stringEnd(src, i) {
    const n = src.length;
    const q = src[i];
    if (src.startsWith(q + q + q, i)) {
      let j = i + 3;
      while (j < n) {
        if (src[j] === "\\") j += 2;
        else if (src.startsWith(q + q + q, j)) return j + 3;
        else j += 1;
      }
      return n;
    }
    let j = i + 1;
    while (j < n) {
      const c = src[j];
      if (c === "\\") j += 2;
      else if (c === q) return j + 1;
      else if (c === "\n") return j;
      else j += 1;
    }
    return n;
  }

  // Returns a list of [class, text]. An empty class means plain text.
  function tokenize(src, tables) {
    const toks = [];
    const push = (cls, text) => {
      if (!text) return;
      const last = toks[toks.length - 1];
      if (last && cls === "" && last[0] === "") last[1] += text;
      else toks.push([cls, text]);
    };
    const n = src.length;
    let i = 0;
    let afterDot = false;
    let expect = null; // "fn" after সংজ্ঞা, "cls" after শ্রেণী

    while (i < n) {
      const ch = src[i];

      if (ch === "#") {
        let j = src.indexOf("\n", i);
        if (j < 0) j = n;
        push("com", src.slice(i, j));
        i = j;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const j = stringEnd(src, i);
        push("str", src.slice(i, j));
        i = j; afterDot = false; expect = null;
        continue;
      }
      if (DIGIT.test(ch)) {
        NUMBER.lastIndex = i;
        const m = NUMBER.exec(src);
        push("num", m[0]);
        i += m[0].length; afterDot = false; expect = null;
        continue;
      }
      WORD.lastIndex = i;
      const w = WORD.exec(src);
      if (w) {
        const word = w[0];
        const j = i + word.length;
        if (STR_PREFIX.test(word) && (src[j] === '"' || src[j] === "'")) {
          const e = stringEnd(src, j);
          push("str", src.slice(i, e));
          i = e; afterDot = false; expect = null;
          continue;
        }
        const key = word.normalize("NFC");
        const info = tables.map.get(key);
        let cls = "";
        if (afterDot) {
          if (tables.methods.has(key)) cls = "method";
        } else if (expect) {
          cls = expect;
        } else if (info) {
          cls = info.cls;
        }
        expect = null;
        if (!afterDot && info) {
          if (info.py === "def") expect = "fn";
          else if (info.py === "class") expect = "cls";
        }
        push(cls, word);
        afterDot = false;
        i = j;
        continue;
      }
      push("", ch);
      if (ch === "\n") { afterDot = false; expect = null; }
      else if (!/\s/.test(ch)) { afterDot = ch === "."; expect = null; }
      i += 1;
    }
    return toks;
  }

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  }

  // HTML: one <div class="ln"> per line
  function toLinesHtml(src, tables) {
    const lines = [];
    let line = "";
    tokenize(src, tables).forEach((t) => {
      const cls = t[0];
      t[1].split("\n").forEach((part, idx) => {
        if (idx > 0) { lines.push(line); line = ""; }
        if (part) line += cls ? '<span class="t-' + cls + '">' + esc(part) + "</span>" : esc(part);
      });
    });
    lines.push(line);
    return lines.map((l) => '<div class="ln">' + l + "</div>").join("");
  }

  const api = { parseKeywords: parseKeywords, tokenize: tokenize, toLinesHtml: toLinesHtml };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.BanglaHL = api;
})(typeof self !== "undefined" ? self : this);
