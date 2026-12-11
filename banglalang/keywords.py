"""Bangla -> Python word tables."""
import unicodedata


def _nfc(table):
    return {unicodedata.normalize("NFC", k): v for k, v in table.items()}


# Keywords, built-in functions, and constants
KEYWORDS = _nfc({
    # control flow
    "যদি": "if",
    "নইলে_যদি": "elif",
    "নাহলে": "else",
    "যতক্ষণ": "while",
    "জন্য": "for",
    "মধ্যে": "in",
    "থামো": "break",
    "চালিয়ে_যাও": "continue",
    "এড়াও": "pass",
    # functions and classes
    "সংজ্ঞা": "def",
    "ফেরত": "return",
    "শ্রেণী": "class",
    "গঠন": "__init__",
    "ল্যাম্বডা": "lambda",
    "উৎপন্ন_করো": "yield",
    "গ্লোবাল": "global",
    # logic
    "এবং": "and",
    "অথবা": "or",
    "না": "not",
    "একই": "is",
    "সত্য": "True",
    "মিথ্যা": "False",
    "কিছুই_নেই": "None",
    # modules
    "আমদানি": "import",
    "থেকে": "from",
    "হিসেবে": "as",
    # errors
    "চেষ্টা": "try",
    "ব্যতিক্রম": "except",
    "অবশেষে": "finally",
    "তোলো": "raise",
    "নিশ্চিত_করো": "assert",
    "মুছো": "del",
    "সহ": "with",
    # built-in functions
    "ছাপাও": "print",
    "ইনপুট": "input",
    "পরিসর": "range",
    "দৈর্ঘ্য": "len",
    "পূর্ণসংখ্যা": "int",
    "দশমিক": "float",
    "লেখা": "str",
    "বুলিয়ান": "bool",
    "তালিকা": "list",
    "অভিধান": "dict",
    "সেট": "set",
    "টাপল": "tuple",
    "যোগফল": "sum",
    "সর্বোচ্চ": "max",
    "সর্বনিম্ন": "min",
    "পরম": "abs",
    "গোল": "round",
    "সাজাও": "sorted",
    "ধরন": "type",
    "খোলো": "open",
    "গণনা_সহ": "enumerate",
    "জিপ": "zip",
    # exceptions
    "ত্রুটি": "Exception",
    "মান_ত্রুটি": "ValueError",
    "ধরন_ত্রুটি": "TypeError",
    "শূন্য_ভাগ_ত্রুটি": "ZeroDivisionError",
    "অবস্থান_ত্রুটি": "IndexError",
    "চাবি_ত্রুটি": "KeyError",
    "নাম_ত্রুটি": "NameError",
})

# Method names (only translated right after a dot, e.g. ফল.যোগ_করো(...))
METHODS = _nfc({
    "যোগ_করো": "append",
    "বাড়াও": "extend",
    "বের_করো": "pop",
    "সরাও": "remove",
    "ক্রমে_সাজাও": "sort",
    "উল্টাও": "reverse",
    "চাবিগুলো": "keys",
    "মানগুলো": "values",
    "জোড়াগুলো": "items",
    "বড়_হাতের": "upper",
    "ছোট_হাতের": "lower",
    "ভাঙো": "split",
    "জোড়ো": "join",
    "ছাঁটো": "strip",
    "বদলাও": "replace",
    "বিন্যাস": "format",
})
