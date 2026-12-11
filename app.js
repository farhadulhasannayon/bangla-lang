(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const el = {
    code: $("code"), stdin: $("stdin"), out: $("output"), py: $("pycode"),
    run: $("run"), stop: $("stop"), clear: $("clear"), showpy: $("showpy"), save: $("save"),
    examples: $("examples"), statusText: $("statusText"), dot: document.querySelector(".dot"),
    pos: $("pos"), kwList: $("kwList"), kwSearch: $("kwSearch"),
    tabOut: $("tabOut"), tabPy: $("tabPy"),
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
  const STORAGE_KEY = "bangla-lang-code";
  const MAX_OUTPUT = 300000;

  let worker = null;
  let ready = false;
  let running = false;
  let outLen = 0;
  let startedAt = 0;
  let keywordData = null;

  // ---------- helpers ----------
  const DIGITS = "০১২৩৪৫৬৭৮৯";
  const bn = (n) => String(n).replace(/\d/g, (d) => DIGITS[d]);

  function setStatus(kind, text) {
    el.dot.className = "dot " + kind;
    el.statusText.textContent = text;
  }

  function updateButtons() {
    el.run.disabled = !ready || running;
    el.stop.disabled = !running;
    el.showpy.disabled = !ready || running;
  }

  function write(text, cls) {
    if (outLen === 0) el.out.textContent = "";
    const span = document.createElement("span");
    if (cls) span.className = cls;
    span.textContent = text;
    el.out.appendChild(span);
    outLen += text.length;
    el.out.scrollTop = el.out.scrollHeight;
  }

  function showTab(which) {
    const isOut = which === "out";
    el.out.hidden = !isOut;
    el.py.hidden = isOut;
    el.tabOut.classList.toggle("active", isOut);
    el.tabPy.classList.toggle("active", !isOut);
  }

  // ---------- worker ----------
  function startWorker() {
    if (worker) worker.terminate();
    ready = false;
    running = false;
    updateButtons();
    setStatus("loading", "রানটাইম লোড হচ্ছে… (প্রথমবার একটু সময় লাগে)");
    worker = new Worker("web/worker.js");
    worker.onmessage = onMessage;
    worker.onerror = () => {
      setStatus("error", "রানটাইম লোড হয়নি");
      write("\n❌ রানটাইম চালু করা যায়নি। ইন্টারনেট সংযোগ ও সার্ভার চালু আছে কিনা দেখো।\n", "err");
    };
  }

  function onMessage(event) {
    const m = event.data;
    switch (m.type) {
      case "ready":
        ready = true;
        updateButtons();
        setStatus("", "প্রস্তুত");
        break;
      case "keywords":
        keywordData = m.data;
        renderKeywords();
        break;
      case "out":
        write(m.text, m.stream === "err" ? "err" : m.stream === "in" ? "inp" : "");
        if (running && outLen > MAX_OUTPUT) {
          stopRun("আউটপুট অনেক বড় হয়ে গেছে, তাই থামানো হয়েছে");
        }
        break;
      case "done": {
        running = false;
        updateButtons();
        setStatus("", "প্রস্তুত");
        const ms = Math.round(performance.now() - startedAt);
        write("\n— শেষ (" + bn(ms) + " ms) —\n", "muted");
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

  // ---------- run / stop ----------
  function run() {
    if (!ready || running) return;
    showTab("out");
    el.out.textContent = "";
    outLen = 0;
    running = true;
    startedAt = performance.now();
    updateButtons();
    setStatus("busy", "চলছে…");
    worker.postMessage({ type: "run", code: el.code.value, stdin: el.stdin.value });
  }

  function stopRun(message) {
    if (!running) return;
    write("\n— " + (message || "প্রোগ্রাম থামানো হয়েছে") + " —\n", "muted");
    startWorker(); // a fresh runtime (kills infinite loops)
  }

  // ---------- editor ----------
  function insertText(text) {
    el.code.focus();
    let ok = false;
    try { ok = document.execCommand("insertText", false, text); } catch (e) { /* ignore */ }
    if (!ok) {
      const s = el.code.selectionStart, e = el.code.selectionEnd;
      el.code.setRangeText(text, s, e, "end");
      el.code.dispatchEvent(new Event("input"));
    }
  }

  function updatePos() {
    const pos = el.code.selectionStart;
    const before = el.code.value.slice(0, pos);
    const line = before.split("\n").length;
    const col = pos - before.lastIndexOf("\n");
    el.pos.textContent = "লাইন " + bn(line) + ", কলাম " + bn(col);
  }

  el.code.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229) return; // Bangla input methods
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      run();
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

  el.code.addEventListener("input", () => {
    try { localStorage.setItem(STORAGE_KEY, el.code.value); } catch (e) { /* ignore */ }
    updatePos();
  });
  ["keyup", "click"].forEach((ev) => el.code.addEventListener(ev, updatePos));

  // ---------- keyword panel ----------
  function renderKeywords() {
    if (!keywordData) return;
    const q = el.kwSearch.value.trim().toLowerCase();
    el.kwList.textContent = "";
    const add = (word, py, isMethod) => {
      if (q && !(word.toLowerCase().includes(q) || py.toLowerCase().includes(q))) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (isMethod ? " method" : "");
      b.append(document.createTextNode(isMethod ? "." + word : word));
      const small = document.createElement("small");
      small.textContent = py;
      b.append(small);
      b.addEventListener("click", () => insertText(isMethod ? "." + word : word));
      el.kwList.appendChild(b);
    };
    Object.entries(keywordData.keywords).forEach(([w, py]) => add(w, py, false));
    Object.entries(keywordData.methods).forEach(([w, py]) => add(w, py, true));
    if (!el.kwList.children.length) {
      el.kwList.innerHTML = '<span class="muted">কিছু পাওয়া যায়নি</span>';
    }
  }
  el.kwSearch.addEventListener("input", renderKeywords);

  // ---------- examples ----------
  EXAMPLES.forEach(([file, title], i) => {
    const o = document.createElement("option");
    o.value = String(i);
    o.textContent = title;
    el.examples.appendChild(o);
  });

  async function loadExample(i) {
    const [file, , sample] = EXAMPLES[i];
    try {
      const res = await fetch("examples/" + file);
      if (!res.ok) throw new Error("HTTP " + res.status);
      el.code.value = await res.text();
      el.stdin.value = sample;
      el.code.dispatchEvent(new Event("input"));
    } catch (e) {
      write("\n❌ উদাহরণ লোড করা যায়নি: " + e.message + "\n", "err");
    }
  }
  el.examples.addEventListener("change", () => {
    if (el.examples.value !== "") loadExample(Number(el.examples.value));
  });

  // ---------- buttons ----------
  el.run.addEventListener("click", run);
  el.stop.addEventListener("click", () => stopRun());
  el.clear.addEventListener("click", () => {
    el.out.textContent = "";
    outLen = 0;
    showTab("out");
  });
  el.tabOut.addEventListener("click", () => showTab("out"));
  el.tabPy.addEventListener("click", () => showTab("py"));
  el.showpy.addEventListener("click", () => {
    if (!ready || running) return;
    showTab("py");
    el.py.textContent = "";
    worker.postMessage({ type: "translate", code: el.code.value });
  });
  el.save.addEventListener("click", () => {
    const blob = new Blob([el.code.value], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "program.bn";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // ---------- start ----------
  if (location.protocol === "file:") {
    $("fileWarning").hidden = false;
  }
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  if (saved) {
    el.code.value = saved;
    updatePos();
  } else {
    loadExample(0);
  }
  startWorker();
})();
