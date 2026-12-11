"""Run translated programs and show errors in Bangla."""
import code
import sys
import traceback

from .translator import translate

# (exception class, message builder) - the first match wins
_MESSAGES = [
    (IndentationError, lambda e: "লাইনের শুরুতে ফাঁকা জায়গা (ইন্ডেন্টেশন) ঠিক নেই"),
    (SyntaxError, lambda e: "লেখার নিয়মে ভুল আছে (সিনট্যাক্স ত্রুটি)"),
    (ZeroDivisionError, lambda e: "শূন্য দিয়ে ভাগ করা যায় না"),
    (NameError, lambda e: "এই নামটি আগে ঠিক করা হয়নি: %s" % getattr(e, "name", "")),
    (IndexError, lambda e: "তালিকার সীমার বাইরের অবস্থান ধরা হয়েছে"),
    (KeyError, lambda e: "এই চাবি (key) পাওয়া যায়নি: %s" % e),
    (ValueError, lambda e: "মানটি সঠিক নয়: %s" % e),
    (TypeError, lambda e: "ধরনের গোলমাল (টাইপ ত্রুটি): %s" % e),
    (AttributeError, lambda e: "এই জিনিসের এমন কোনো বৈশিষ্ট্য/ফাংশন নেই: %s" % e),
    (FileNotFoundError, lambda e: "ফাইল পাওয়া যায়নি: %s" % e),
    (ModuleNotFoundError, lambda e: "মডিউল পাওয়া যায়নি: %s" % e),
    (EOFError, lambda e: "ইনপুট পাওয়া যায়নি"),
]


def _describe(exc):
    for cls, make in _MESSAGES:
        if isinstance(exc, cls):
            return make(exc)
    return "%s: %s" % (type(exc).__name__, exc)


def _line_number(exc, filename):
    if isinstance(exc, SyntaxError) and exc.lineno:
        return exc.lineno
    lineno, tb = None, exc.__traceback__
    while tb:
        if tb.tb_frame.f_code.co_filename == filename:
            lineno = tb.tb_lineno
        tb = tb.tb_next
    return lineno


def run_source(source, filename="<bangla>", debug=False):
    """Run Bangla source code. Returns an exit code."""
    python_code = translate(source)
    try:
        compiled = compile(python_code, filename, "exec")
        exec(compiled, {"__name__": "__main__", "__file__": filename})
        return 0
    except SystemExit as e:
        return e.code if isinstance(e.code, int) else 0
    except KeyboardInterrupt:
        print("\nপ্রোগ্রাম বন্ধ করা হয়েছে।")
        return 130
    except BaseException as exc:
        lineno = _line_number(exc, filename)
        where = " (লাইন %d)" % lineno if lineno else ""
        print("\n❌ ত্রুটি%s: %s" % (where, _describe(exc)), file=sys.stderr)
        lines = source.splitlines()
        if lineno and 0 < lineno <= len(lines):
            print("   ➜ " + lines[lineno - 1].strip(), file=sys.stderr)
        if debug:
            traceback.print_exc()
        return 1


class BanglaConsole(code.InteractiveConsole):
    """Interactive prompt that translates every line first."""

    def push(self, line, *args, **kwargs):
        return super().push(translate(line), *args, **kwargs)


def repl():
    banner = ("বাংলা প্রোগ্রামিং ভাষা - ইন্টারেক্টিভ মোড\n"
              "বের হতে লিখুন: exit()  অথবা Ctrl+Z / Ctrl+D")
    BanglaConsole().interact(banner=banner, exitmsg="বিদায়!")
