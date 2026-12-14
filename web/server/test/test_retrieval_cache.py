import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "src"))

from retrieval_cache import LRUCache


class LRUCacheTests(unittest.TestCase):
    def test_evicts_least_recently_used_entry(self):
        cache = LRUCache(max_size=2)
        cache.put("first", 1)
        cache.put("second", 2)
        self.assertEqual(cache.get("first"), 1)
        cache.put("third", 3)

        self.assertIsNone(cache.get("second"))
        self.assertEqual(cache.get("first"), 1)
        self.assertEqual(cache.get("third"), 3)

    def test_get_refreshes_recency(self):
        cache = LRUCache(max_size=2)
        cache.put("a", "A")
        cache.put("b", "B")
        cache.get("a")
        cache.put("c", "C")

        self.assertIsNone(cache.get("b"))
        self.assertEqual(len(cache), 2)

    def test_replacing_key_does_not_create_duplicate_entry(self):
        cache = LRUCache(max_size=2)
        cache.put("same", 1)
        cache.put("same", 2)

        self.assertEqual(cache.get("same"), 2)
        self.assertEqual(len(cache), 1)

    def test_rejects_invalid_capacity(self):
        for value in (0, -1, True, 1.5):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    LRUCache(max_size=value)
