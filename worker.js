// Runs the Bangla language inside Pyodide (Python in the browser).
// It loads the real files from ../banglalang so the web version
// behaves exactly like the command-line version.
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
importScripts(PYODIDE_URL + "pyodide.js");

const FILES = ["__init__.py", "keywords.py", "translator.py", "runner.py"];
let pyodide = null;
let stdinLines = [];

function send(type, data) {
  self.postMessage(Object.assign({ type: type }, data || {}));
}

function makeWriter(stream) {
  const decoder = new TextDecoder();
  return {
    write(buf) {
      send("out", { stream: stream, text: decoder.decode(buf, { stream: true }) });
      return buf.length;
    },
  };
}

async function init() {
  try {
    pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
    pyodide.FS.mkdirTree("/bangla/banglalang");
    for (const name of FILES) {
      const res = await fetch(new URL("../banglalang/" + name, self.location.href));
      if (!res.ok) throw new Error(name + " লোড করা যায়নি (HTTP " + res.status + ")");
      pyodide.FS.writeFile("/bangla/banglalang/" + name, await res.text());
    }
    pyodide.runPython("import sys\nsys.path.insert(0, '/bangla')");

    pyodide.setStdout(makeWriter("out"));
    pyodide.setStderr(makeWriter("err"));
    pyodide.setStdin({
      stdin: () => {
        if (stdinLines.length === 0) return null; // end of input
        const line = stdinLines.shift();
        send("out", { stream: "in", text: line + "\n" }); // echo what was typed
        return line;
      },
    });

    const json = pyodide.runPython(
      "import json\n" +
      "from banglalang.keywords import KEYWORDS, METHODS\n" +
      "json.dumps({'keywords': KEYWORDS, 'methods': METHODS}, ensure_ascii=False)"
    );
    send("keywords", { data: JSON.parse(json) });
    send("ready");
  } catch (e) {
    send("fatal", { message: String(e && e.message ? e.message : e) });
  }
}

function setSource(code) {
  pyodide.globals.set("_bangla_src", code);
}

self.onmessage = (event) => {
  const m = event.data;
  if (!pyodide) return;
  if (m.type === "run") {
    stdinLines = m.stdin ? m.stdin.split(/\r?\n/) : [];
    if (stdinLines.length && stdinLines[stdinLines.length - 1] === "") stdinLines.pop();
    setSource(m.code);
    let rc = 0;
    try {
      rc = pyodide.runPython(
        "from banglalang import run_source\n" +
        "run_source(_bangla_src, 'প্রোগ্রাম.bn')"
      );
    } catch (e) {
      send("out", { stream: "err", text: "\n❌ " + String(e) + "\n" });
      rc = 1;
    }
    send("done", { code: rc });
  } else if (m.type === "translate") {
    setSource(m.code);
    const text = pyodide.runPython("from banglalang import translate\ntranslate(_bangla_src)");
    send("translated", { text: text });
  }
};

init();
