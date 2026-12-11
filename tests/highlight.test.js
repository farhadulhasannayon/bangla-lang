// Run with:  node tests/highlight.test.js
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const HL = require("../web/highlight.js");

const kwText = fs.readFileSync(path.join(__dirname, "..", "banglalang", "keywords.py"), "utf8");
const T = HL.parseKeywords(kwText);
const classes = (src) => HL.tokenize(src, T).filter((t) => t[0]).map((t) => t[0] + ":" + t[1]);

assert(T.map.size > 50, "keywords parsed");
assert(T.methods.has("যোগ_করো"), "methods parsed");

assert.deepStrictEqual(classes('ছাপাও("হ্যালো") # নোট'),
  ["builtin:ছাপাও", "str:\"হ্যালো\"", "com:# নোট"]);
assert.deepStrictEqual(classes("যদি ক == ১২:\n    এড়াও"),
  ["kw:যদি", "num:১২", "kw:এড়াও"]);
assert.deepStrictEqual(classes("সংজ্ঞা যোগ(ক):"), ["kw:সংজ্ঞা", "fn:যোগ"]);
assert.deepStrictEqual(classes("শ্রেণী ছাত্র:"), ["kw:শ্রেণী", "cls:ছাত্র"]);
assert.deepStrictEqual(classes("ফল.যোগ_করো(১)"), ["method:যোগ_করো", "num:১"]);
assert.deepStrictEqual(classes("চেষ্টা_সংখ্যা = ১"), ["num:১"]); // longer name is not a keyword
assert.deepStrictEqual(classes('f"{দৈর্ঘ্য(ক)}"'), ['str:f"{দৈর্ঘ্য(ক)}"']);
assert.deepStrictEqual(classes("x = সত্য"), ["const:সত্য"]);
assert.deepStrictEqual(classes('"""লাইন\nদুই""" ছাপাও'), ['str:"""লাইন\nদুই"""', "builtin:ছাপাও"]);

// one div per line, empty lines kept, "<" escaped
const html = HL.toLinesHtml("ক = 1 < 2\n\nখ", T);
assert.strictEqual((html.match(/class="ln"/g) || []).length, 3);
assert(html.includes("&lt;"));

console.log("highlight tests OK");
