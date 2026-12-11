"""Translate Bangla source code to Python source code.

The translator scans the text itself, so strings and comments are never
touched (except {...} parts of f-strings), and line numbers stay the same.
"""
import unicodedata

from .keywords import KEYWORDS, METHODS

BN_DIGITS = {ord(b): a for a, b in zip("0123456789", "০১২৩৪৫৬৭৮৯")}
_F_PREFIXES = {"f", "fr", "rf"}


def _is_word_start(ch):
    return ch == "_" or ch.isalpha()


def _is_word_part(ch):
    return ch == "_" or ch.isalnum() or unicodedata.category(ch) in ("Mn", "Mc")


def _convert_word(word, after_dot):
    key = unicodedata.normalize("NFC", word)
    if after_dot:
        return METHODS.get(key, word)
    return KEYWORDS.get(key, word)


def _string_end(src, i):
    """Return the index just after the string that starts at src[i]."""
    n = len(src)
    q = src[i]
    if src.startswith(q * 3, i):
        j = i + 3
        while j < n:
            if src[j] == "\\":
                j += 2
            elif src.startswith(q * 3, j):
                return j + 3
            else:
                j += 1
        return n
    j = i + 1
    while j < n:
        c = src[j]
        if c == "\\":
            j += 2
        elif c == q:
            return j + 1
        elif c == "\n":
            return j
        else:
            j += 1
    return n


def _translate_fstring(text):
    """Translate only the {expression} parts of an f-string."""
    out = []
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if ch == "{":
            if text.startswith("{{", i):
                out.append("{{")
                i += 2
                continue
            depth, k = 1, i + 1
            while k < n and depth:
                if text[k] == "{":
                    depth += 1
                elif text[k] == "}":
                    depth -= 1
                k += 1
            inner = text[i + 1:k - 1] if depth == 0 else text[i + 1:k]
            out.append("{" + translate(inner) + ("}" if depth == 0 else ""))
            i = k
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def translate(source):
    out = []
    i, n = 0, len(source)
    prev = ""            # last non-space character seen
    pending_f = False    # the next string is an f-string

    while i < n:
        ch = source[i]

        if ch == "#":                                  # comment
            j = source.find("\n", i)
            j = n if j == -1 else j
            out.append(source[i:j])
            i = j
            pending_f = False
            continue

        if ch in "'\"":                                # string
            j = _string_end(source, i)
            text = source[i:j]
            out.append(_translate_fstring(text) if pending_f else text)
            pending_f = False
            prev = source[j - 1] if j > i else prev
            i = j
            continue

        if _is_word_start(ch):                         # name / keyword
            j = i + 1
            while j < n and _is_word_part(source[j]):
                j += 1
            word = source[i:j]
            out.append(_convert_word(word, prev == "."))
            pending_f = (word.lower() in _F_PREFIXES and j < n
                         and source[j] in "'\"")
            prev = word[-1]
            i = j
            continue

        pending_f = False
        if ord(ch) in BN_DIGITS:                       # Bangla digit
            out.append(ch.translate(BN_DIGITS))
            prev = "0"
        else:
            out.append(ch)
            if not ch.isspace():
                prev = ch
        i += 1

    return "".join(out)
