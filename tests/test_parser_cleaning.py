"""Regression tests for BIS SP-21 PDF text cleaning."""

import unittest

from src.parse_bis_pdf import clean_page_text


class PageHeaderCleaningTests(unittest.TestCase):
    def test_removes_legacy_2005_running_header(self):
        self.assertEqual(
            clean_page_text("1.14\nSP 21 : 2005\nUseful standard text"),
            "Useful standard text",
        )

    def test_removes_post_2009_running_header(self):
        self.assertEqual(
            clean_page_text("2.03\nSP 21 : 2015\nUseful standard text"),
            "Useful standard text",
        )

    def test_removes_future_four_digit_edition_header(self):
        self.assertEqual(
            clean_page_text("3.01\nSP 21: 2024\nUseful standard text"),
            "Useful standard text",
        )

    def test_preserves_body_without_header(self):
        self.assertEqual(
            clean_page_text("SP 21 : 2005 is cited in this paragraph."),
            "SP 21 : 2005 is cited in this paragraph.",
        )

    def test_does_not_remove_unrelated_page_number(self):
        self.assertEqual(
            clean_page_text("1.14\nA normal heading\nBody text"),
            "1.14\nA normal heading\nBody text",
        )


if __name__ == "__main__":
    unittest.main()
