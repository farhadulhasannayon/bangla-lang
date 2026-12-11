import argparse
import sys

from . import __version__
from .runner import repl, run_source
from .translator import translate


def main(argv=None):
    for stream in (sys.stdout, sys.stderr, sys.stdin):
        try:
            stream.reconfigure(encoding="utf-8")
        except Exception:
            pass

    parser = argparse.ArgumentParser(
        prog="bangla", description="বাংলা প্রোগ্রামিং ভাষা (Bangla programming language)")
    parser.add_argument("file", nargs="?", help="the .bn file to run (omit for interactive mode)")
    parser.add_argument("--show", action="store_true",
                        help="print the translated Python code instead of running it")
    parser.add_argument("--debug", action="store_true",
                        help="show the full Python traceback on errors")
    parser.add_argument("--version", action="version", version="bangla " + __version__)
    args = parser.parse_args(argv)

    if not args.file:
        repl()
        return 0

    try:
        with open(args.file, encoding="utf-8") as f:
            source = f.read()
    except OSError as e:
        print("ফাইল খোলা যায়নি: %s" % e, file=sys.stderr)
        return 1

    if args.show:
        print(translate(source))
        return 0
    return run_source(source, filename=args.file, debug=args.debug)
