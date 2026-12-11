import contextlib
import io
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from banglalang import translate, run_source


def run(src):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        code = run_source(src)
    return code, buf.getvalue()


class TranslatorTests(unittest.TestCase):
    def test_print(self):
        self.assertEqual(translate('ছাপাও("হ্যালো")'), 'print("হ্যালো")')

    def test_if_elif_else(self):
        src = "যদি ক:\n    এড়াও\nনইলে_যদি খ:\n    এড়াও\nনাহলে:\n    এড়াও"
        self.assertEqual(translate(src),
                         "if ক:\n    pass\nelif খ:\n    pass\nelse:\n    pass")

    def test_strings_and_comments_untouched(self):
        src = 'ছাপাও("যদি এবং ১২৩")  # যদি comment ১'
        self.assertEqual(translate(src), 'print("যদি এবং ১২৩")  # যদি comment ১')

    def test_digits(self):
        self.assertEqual(translate("ক = ১২৩ + ৪.৫"), "ক = 123 + 4.5")

    def test_method_after_dot(self):
        self.assertEqual(translate("ফল.যোগ_করো(১)"), "ফল.append(1)")

    def test_keyword_inside_longer_name(self):
        self.assertEqual(translate("চেষ্টা_সংখ্যা = ১"), "চেষ্টা_সংখ্যা = 1")

    def test_fstring(self):
        self.assertEqual(translate('f"{দৈর্ঘ্য(ফল)} টি"'), 'f"{len(ফল)} টি"')

    def test_line_numbers_preserved(self):
        src = "ক = ১\n\nখ = ২\n"
        self.assertEqual(translate(src).count("\n"), src.count("\n"))


class RunTests(unittest.TestCase):
    def test_hello(self):
        code, out = run('ছাপাও("হ্যালো বিশ্ব!")')
        self.assertEqual((code, out), (0, "হ্যালো বিশ্ব!\n"))

    def test_loop_and_function(self):
        src = ("সংজ্ঞা বর্গ(ন):\n    ফেরত ন * ন\n"
               "জন্য i মধ্যে পরিসর(১, ৪):\n    ছাপাও(বর্গ(i))")
        self.assertEqual(run(src)[1], "1\n4\n9\n")

    def test_class(self):
        src = ("শ্রেণী ক:\n    সংজ্ঞা গঠন(নিজে):\n        নিজে.ম = ৭\n"
               "ছাপাও(ক().ম)")
        self.assertEqual(run(src)[1], "7\n")

    def test_try_except(self):
        src = ("চেষ্টা:\n    ছাপাও(১ / ০)\nব্যতিক্রম শূন্য_ভাগ_ত্রুটি:\n"
               "    ছাপাও(\"ভাগ হয় না\")")
        self.assertEqual(run(src)[1], "ভাগ হয় না\n")

    def test_error_returns_1(self):
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            code = run_source("ছাপাও(অজানা)")
        self.assertEqual(code, 1)
        self.assertIn("লাইন ১", err.getvalue().replace("1", "১"))


if __name__ == "__main__":
    unittest.main()
