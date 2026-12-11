(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const el = {
    work: $("work"), splitter: $("splitter"),
    code: $("code"), hl: $("hl"), hlWrap: $("hlWrap"), stdin: $("stdin"),
    out: $("output"), py: $("pycode"),
    run: $("run"), runLabel: $("runLabel"), clear: $("clear"), save: $("save"),
    showpy: $("showpy"), rail: $("rail"), dot: $("dot"), statusText: $("statusText"), pos: $("pos"),
    tabOut: $("tabOut"), tabPy: $("tabPy"), theme: $("theme"),
    kwBtn: $("kwBtn"), kwClose: $("kwClose"), kwSearch: $("kwSearch"), kwList: $("kwList"),
    drawer: $("drawer"), scrim: $("scrim"),
  };

  // [file, title, sample input]
  const EXAMPLES = [
    ["01_hello.bn", "প্রথম প্রোগ্রাম", "রিয়া"],
    ["02_condition.bn", "শর্ত (যদি / নাহলে)", "20"],
    ["03_loops.bn", "লুপ", ""],
    ["04_functions.bn", "ফাংশন", ""],
    ["05_list.bn", "তালিকা ও অভিধান", ""],
    ["06_calculator.bn", "ক্যালকুলেটর", "10\n/\n0\nহ্যাঁ\n6\n*\n7\nনা"],
    ["07_class.bn", "শ্রেণী (class)", ""],
    ["08_guess_game.bn", "অনুমান খেলা", "1\n2\n3\n4\n5\n6\n7\n8\n9\n10"],
  ];
  const CODE_KEY = "bangla-lang-code";
  const THEME_KEY = "bangla-theme";
  const MAX_OUTPUT = 300000;

  let worker = null;
  let ready = false;
  let running = false;
  let outLen = 0;
  let startedAt = 0;
  let tab = "out";
  let tables = { map: new Map(), methods: new Set(), groups: [] };
  let translateTimer = 0;

  const DIGITS = "০১২৩৪৫৬৭৮৯";
  const bn = (n) => String(n).replace(/\d/g, (d) => DIGITS[d]);

  // ---------- status / buttons ----------
  function setStatus(kind, text) {
    el.dot.className = "dot " + kind;
    el.statusText.textContent = text;
  }

  function updateRunButton() {
    el.run.disabled = !ready && !running;
    el.run.classList.toggle("running", running);
    el.runLabel.textContent = running ? "থামাও" : "চালাও";
  }

  // ---------- output ----------
  function write(text, cls) {
    const span = document.createElement("span");
    if (cls) span.className = cls;
    span.textContent = text;
    el.out.appendChild(span);
    outLen += text.length;
    el.out.scrollTop = el.out.scrollHeight;
  }

  function showTab(which) {
    tab = which;
    const isOut = which === "out";
    el.out.hidden = !isOut;
    el.py.hidden = isOut;
    el.tabOut.classList.toggle("active", isOut);
    el.tabPy.classList.toggle("active", !isOut);
    el.tabOut.setAttribute("aria-selected", String(isOut));
    el.tabPy.setAttribute("aria-selected", String(!isOut));
    if (!isOut) requestTranslate();
  }

  // ---------- worker ----------
  function startWorker() {
    if (worker) worker.terminate();
    ready = false;
    running = false;
    updateRunButton();
    setStatus("loading", "রানটাইম লোড হচ্ছে… (প্রথমবার একটু সময় লাগে)");
    worker = new Worker("web/worker.js");
    worker.onmessage = onMessage;
    worker.onerror = () => {
      setStatus("error", "রানটাইম লোড হয়নি");
      write("\n❌ রানটাইম চালু করা যায়নি। ইন্টারনেট সংযোগ আছে কিনা এবং সার্ভার চালু আছে কিনা দেখো।\n", "err");
    };
  }

  function onMessage(event) {
    const m = event.data;
    switch (m.type) {
      case "ready":
        ready = true;
        updateRunButton();
        setStatus("", "প্রস্তুত");
        if (tab === "py") requestTranslate();
        break;
      case "out":
        write(m.text, m.stream === "err" ? "err" : m.stream === "in" ? "inp" : "");
        if (running && outLen > MAX_OUTPUT) stopRun("আউটপুট অনেক বড় হয়ে গেছে, তাই থামানো হয়েছে");
        break;
      case "done": {
        running = false;
        updateRunButton();
        setStatus("", "প্রস্তুত");
        const ms = Math.round(performance.now() - startedAt);
        write("\n— শেষ (" + bn(ms) + " ms) —\n", "muted");
        if (tab === "py") requestTranslate();
        break;
      }
      case "translated":
        el.py.textContent = m.text;
        break;
      case "fatal":
        setStatus("error", "রানটাইম লোড হয়নি");
        write("\n❌ " + m.message + "\n", "err");
        break;
    }
  }

  function requestTranslate() {
    if (!ready || running) return;
    worker.postMessage({ type: "translate", code: el.code.value });
  }

  function run() {
    if (!ready || running) return;
    showTab("out");
    el.out.textContent = "";
    outLen = 0;
    running = true;
    startedAt = performance.now();
    updateRunButton();
    setStatus("busy", "চলছে…");
    worker.postMessage({ type: "run", code: el.code.value, stdin: el.stdin.value });
  }

  function stopRun(message) {
    if (!running) return;
    write("\n— " + (message || "প্রোগ্রাম থামানো হয়েছে") + " —\n", "muted");
    startWorker(); // a fresh runtime also ends infinite loops
  }

  // ---------- editor ----------
  function renderHighlight() {
    el.hl.innerHTML = BanglaHL.toLinesHtml(el.code.value, tables);
  }

  function syncScroll() {
    el.hlWrap.scrollTop = el.code.scrollTop;
    el.hlWrap.scrollLeft = el.code.scrollLeft;
  }

  function updatePos() {
    const pos = el.code.selectionStart;
    const before = el.code.value.slice(0, pos);
    const line = before.split("\n").length;
    const col = pos - before.lastIndexOf("\n");
    el.pos.textContent = "লাইন " + bn(line) + ", কলাম " + bn(col);
  }

  function insertText(text) {
    el.code.focus();
    let ok = false;
    try { ok = document.execCommand("insertText", false, text); } catch (e) { /* ignore */ }
    if (!ok) {
      el.code.setRangeText(text, el.code.selectionStart, el.code.selectionEnd, "end");
      el.code.dispatchEvent(new Event("input"));
    }
  }

  function setCode(text) {
    el.code.value = text;
    el.code.scrollTop = 0;
    el.code.scrollLeft = 0;
    onCodeChanged();
  }

  function onCodeChanged() {
    try { localStorage.setItem(CODE_KEY, el.code.value); } catch (e) { /* ignore */ }
    renderHighlight();
    syncScroll();
    updatePos();
    if (tab === "py") {
      clearTimeout(translateTimer);
      translateTimer = setTimeout(requestTranslate, 250);
    }
  }

  el.code.addEventListener("input", onCodeChanged);
  el.code.addEventListener("scroll", syncScroll);
  ["keyup", "click", "focus"].forEach((ev) => el.code.addEventListener(ev, updatePos));

  el.code.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229) return; // Bangla input methods
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (running) stopRun(); else run();
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      insertText("    ");
    } else if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const v = el.code.value;
      const pos = el.code.selectionStart;
      const lineStart = v.lastIndexOf("\n", pos - 1) + 1;
      const line = v.slice(lineStart, pos);
      const indent = line.match(/^[ \t]*/)[0];
      const extra = /:\s*$/.test(line) ? "    " : "";
      e.preventDefault();
      insertText("\n" + indent + extra);
    }
  });

  // ---------- keywords (read from banglalang/keywords.py) ----------
  async function loadKeywords() {
    try {
      const res = await fetch("banglalang/keywords.py");
      if (!res.ok) throw new Error("HTTP " + res.status);
      tables = BanglaHL.parseKeywords(await res.text());
      renderHighlight();
      renderDrawer();
    } catch (e) {
      el.kwList.textContent = "শব্দভাণ্ডার লোড করা যায়নি: " + e.message;
    }
  }

  function renderDrawer() {
    const q = el.kwSearch.value.trim().toLowerCase();
    el.kwList.textContent = "";
    tables.groups.forEach((g) => {
      const isMethod = g.category === "methods";
      const items = g.items.filter((it) =>
        !q || it.word.toLowerCase().includes(q) || it.py.toLowerCase().includes(q));
      if (!items.length) return;
      const h = document.createElement("h3");
      h.textContent = g.title;
      el.kwList.appendChild(h);
      items.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "kw-row";
        const w = document.createElement("b");
        w.textContent = (isMethod ? "." : "") + it.word;
        const p = document.createElement("span");
        p.textContent = it.py;
        b.append(w, p);
        b.addEventListener("click", () => insertText((isMethod ? "." : "") + it.word));
        el.kwList.appendChild(b);
      });
    });
    if (!el.kwList.children.length) {
      const d = document.createElement("div");
      d.className = "kw-empty";
      d.textContent = "কিছু পাওয়া যায়নি";
      el.kwList.appendChild(d);
    }
  }

  function openDrawer() {
    el.drawer.classList.add("open");
    el.drawer.setAttribute("aria-hidden", "false");
    el.scrim.hidden = false;
    el.kwSearch.focus();
  }
  function closeDrawer() {
    el.drawer.classList.remove("open");
    el.drawer.setAttribute("aria-hidden", "true");
    el.scrim.hidden = true;
  }
  el.kwBtn.addEventListener("click", openDrawer);
  el.kwClose.addEventListener("click", closeDrawer);
  el.scrim.addEventListener("click", closeDrawer);
  el.kwSearch.addEventListener("input", renderDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  // ---------- examples (buttons on the left rail) ----------
  const railButtons = EXAMPLES.map(([, title], i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rail-btn";
    b.textContent = bn(i + 1);
    b.title = title;
    b.setAttribute("aria-label", "উদাহরণ " + bn(i + 1) + ": " + title);
    b.addEventListener("click", () => loadExample(i));
    el.rail.appendChild(b);
    return b;
  });

  function markExample(i) {
    railButtons.forEach((b, k) => b.classList.toggle("active", k === i));
  }

  async function loadExample(i) {
    const [file, , sample] = EXAMPLES[i];
    try {
      const res = await fetch("examples/" + file);
      if (!res.ok) throw new Error("HTTP " + res.status);
      setCode(await res.text());
      el.stdin.value = sample;
      markExample(i);
    } catch (e) {
      write("\n❌ উদাহরণ লোড করা যায়নি: " + e.message + "\n", "err");
    }
  }

  // typing means the code is no longer the untouched example
  el.code.addEventListener("input", () => markExample(-1));

  // ---------- buttons ----------
  el.run.addEventListener("click", () => (running ? stopRun() : run()));
  el.clear.addEventListener("click", () => {
    el.out.textContent = "";
    outLen = 0;
    showTab("out");
  });
  el.tabOut.addEventListener("click", () => showTab("out"));
  el.tabPy.addEventListener("click", () => showTab("py"));
  el.showpy.addEventListener("click", () => showTab("py"));
  el.save.addEventListener("click", () => {
    const blob = new Blob([el.code.value], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "main.bn";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  el.theme.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
  });

  // ---------- resizable panels ----------
  let leftPct = 56;
  function setLeft(p) {
    leftPct = Math.min(75, Math.max(25, p));
    el.work.style.setProperty("--left", leftPct + "%");
  }
  let dragging = false;
  el.splitter.addEventListener("pointerdown", (e) => {
    dragging = true;
    el.splitter.setPointerCapture(e.pointerId);
    document.body.classList.add("dragging");
  });
  el.splitter.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const r = el.work.getBoundingClientRect();
    setLeft(((e.clientX - r.left) / r.width) * 100);
  });
  ["pointerup", "pointercancel"].forEach((ev) => el.splitter.addEventListener(ev, () => {
    dragging = false;
    document.body.classList.remove("dragging");
  }));
  el.splitter.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); setLeft(leftPct - 3); }
    if (e.key === "ArrowRight") { e.preventDefault(); setLeft(leftPct + 3); }
  });

  // ---------- start ----------
  if (location.protocol === "file:") $("fileWarning").hidden = false;

  let saved = null;
  try { saved = localStorage.getItem(CODE_KEY); } catch (e) { /* ignore */ }
  if (saved) setCode(saved); else loadExample(0);

  loadKeywords();
  startWorker();
})();
