# বাংলা প্রোগ্রামিং ভাষা (Bangla Programming Language)

A Python-like programming language written in Bangla. Write code with Bangla
keywords (`ছাপাও`, `যদি`, `জন্য` ...), and it is translated to Python and run.
Bangla digits (`০১২৩৪৫৬৭৮৯`) and Bangla variable names work too, and error
messages are shown in Bangla.

## Requirements
Python 3.8+ (no other packages needed).

## Run a program
```bash
python bangla.py examples/01_hello.bn
```
(Use `python3` on Mac/Linux if `python` doesn't work.)

In VS Code: open a `.bn` file and press **Ctrl+Shift+B** to run it.

Other commands:
```bash
python bangla.py                     # interactive mode
python bangla.py file.bn --show      # see the translated Python code
python bangla.py file.bn --debug     # full Python traceback on errors
python tests/test_translator.py      # run the tests
```

> **Windows:** if Bangla text looks broken in the terminal, run `chcp 65001`
> first, and use a font that supports Bangla.

## অনলাইন কম্পাইলার (Online Compiler)

The project includes a full-screen web page where you can write and run Bangla code in the
browser: code editor with line numbers and syntax colors, output panel, input box, examples,
keyword list, a "Python code" tab, light/dark theme, and resizable panels.
Your code never leaves your computer: it runs with [Pyodide](https://pyodide.org).

**Run it on your computer**
```bash
python -m http.server 8000
```
Then open <http://localhost:8000>. (In VS Code: `Terminal > Run Task > Start online compiler`.)
Opening `index.html` by double-click does **not** work, a local server is needed.

**Put it online with GitHub Pages (free)**
1. Push the project to GitHub.
2. Repo **Settings > Pages**, Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**, then **Save**.
3. After 1-2 minutes it is live at `https://YOUR-USERNAME.github.io/bangla-lang/`.

**Keep the folder structure exactly as in the zip** (`index.html` next to the `web/`, `banglalang/` and `examples/` folders). If a file is missing, the page shows a red box listing it.

The first load downloads the Python runtime (about 10 MB), so it takes a few seconds.

## Hello World
```
ছাপাও("হ্যালো বিশ্ব!")
```

## Keywords

| বাংলা | Python | | বাংলা | Python |
|---|---|---|---|---|
| ছাপাও | print | | যদি | if |
| ইনপুট | input | | নইলে_যদি | elif |
| পরিসর | range | | নাহলে | else |
| দৈর্ঘ্য | len | | যতক্ষণ | while |
| পূর্ণসংখ্যা | int | | জন্য | for |
| দশমিক | float | | মধ্যে | in |
| লেখা | str | | থামো | break |
| বুলিয়ান | bool | | চালিয়ে_যাও | continue |
| তালিকা | list | | এড়াও | pass |
| অভিধান | dict | | সংজ্ঞা | def |
| সেট | set | | ফেরত | return |
| টাপল | tuple | | শ্রেণী | class |
| যোগফল | sum | | গঠন | \_\_init\_\_ |
| সর্বোচ্চ | max | | ল্যাম্বডা | lambda |
| সর্বনিম্ন | min | | উৎপন্ন_করো | yield |
| পরম | abs | | গ্লোবাল | global |
| গোল | round | | এবং | and |
| সাজাও | sorted | | অথবা | or |
| ধরন | type | | না | not |
| খোলো | open | | একই | is |
| গণনা_সহ | enumerate | | সত্য | True |
| জিপ | zip | | মিথ্যা | False |
| আমদানি | import | | কিছুই_নেই | None |
| থেকে | from | | চেষ্টা | try |
| হিসেবে | as | | ব্যতিক্রম | except |
| সহ | with | | অবশেষে | finally |
| মুছো | del | | তোলো | raise |
| নিশ্চিত_করো | assert | | | |

**Exceptions:** ত্রুটি (Exception), মান_ত্রুটি (ValueError), ধরন_ত্রুটি (TypeError),
শূন্য_ভাগ_ত্রুটি (ZeroDivisionError), অবস্থান_ত্রুটি (IndexError),
চাবি_ত্রুটি (KeyError), নাম_ত্রুটি (NameError)

**Methods** (after a dot, e.g. `ফল.যোগ_করো("আম")`):
যোগ_করো (append), বাড়াও (extend), বের_করো (pop), সরাও (remove),
ক্রমে_সাজাও (sort), উল্টাও (reverse), চাবিগুলো (keys), মানগুলো (values),
জোড়াগুলো (items), বড়_হাতের (upper), ছোট_হাতের (lower), ভাঙো (split),
জোড়ো (join), ছাঁটো (strip), বদলাও (replace), বিন্যাস (format)

## Good to know
- Text inside quotes and `#` comments is never translated.
- In f-strings, the `{...}` parts are translated: `f"{দৈর্ঘ্য(ফল)}"` works.
- Python modules and anything not listed above keep their English names:
  `আমদানি random`, `random.randint(১, ১০)`.
- Don't use a keyword as a variable name (e.g. `পরিসর = 5` would replace `range`).
- Indentation works exactly like Python (4 spaces).

## Project structure
```
bangla-lang/
├── index.html             # online compiler page
├── web/
│   ├── style.css          # page design (light + dark theme)
│   ├── app.js             # editor, buttons, output, panels
│   ├── highlight.js       # syntax colors (reads banglalang/keywords.py)
│   └── worker.js          # runs Bangla code with Pyodide
├── bangla.py              # command line: run this
├── banglalang/
│   ├── keywords.py        # Bangla -> Python word tables (add new words here)
│   ├── translator.py      # the translator
│   ├── runner.py          # runs code, Bangla errors, interactive mode
│   └── cli.py             # command-line options
├── examples/              # sample programs (.bn)
├── tests/
│   ├── test_translator.py # python tests
│   └── highlight.test.js  # node tests for the highlighter
└── .vscode/tasks.json     # Ctrl+Shift+B runs the current file; also starts the web server
```

## Add your own words
Open `banglalang/keywords.py` and add a line, for example:
```python
"ঘুমাও": "sleep",
```
