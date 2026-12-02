"""The thank-you box of the landing page: the Pix code and what the page is given (tools/thanks.py)."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import thanks  # noqa: E402

KEY = "123e4567-e89b-12d3-a456-426655440000"


def fields(code: str) -> dict[str, str]:
    out, i = {}, 0
    while i < len(code):
        tag, size = code[i:i + 2], int(code[i + 2:i + 4])
        out[tag] = code[i + 4:i + 4 + size]
        i += 4 + size
    return out


class Crc(unittest.TestCase):
    def test_the_standard_check_value(self):
        self.assertEqual(thanks.crc16("123456789"), "29B1")


class PixCode(unittest.TestCase):
    def test_carries_key_amount_and_receiver(self):
        got = fields(thanks.pix_code(KEY, "Açaí & Cia", "São Paulo", 1990))
        self.assertEqual(got["00"], "01")
        self.assertEqual(fields(got["26"]), {"00": "br.gov.bcb.pix", "01": KEY})
        self.assertEqual((got["53"], got["54"], got["58"]), ("986", "19.90", "BR"))
        self.assertEqual((got["59"], got["60"]), ("ACAI  CIA", "SAO PAULO"))

    def test_ends_with_its_own_crc(self):
        code = thanks.pix_code(KEY, "Shop", "Town", 990)
        self.assertEqual(code[-8:-4], "6304")
        self.assertEqual(code[-4:], thanks.crc16(code[:-4]))

    def test_no_amount_leaves_it_to_the_payer(self):
        self.assertNotIn("54", fields(thanks.pix_code(KEY, "Shop", "Town")))

    def test_long_names_are_cut_to_what_banks_accept(self):
        got = fields(thanks.pix_code(KEY, "A" * 40, "B" * 40, 100))
        self.assertEqual((len(got["59"]), len(got["60"])), (25, 15))

    def test_refuses_what_a_bank_would_refuse(self):
        for key, name, cents in (("", "Shop", 100), ("a b", "Shop", 100), (KEY, "!!!", 100), (KEY, "Shop", 0)):
            with self.assertRaises(ValueError):
                thanks.pix_code(key, name, "Town", cents)

    def test_fits_the_repository_qr_encoder(self):
        self.assertIn("<svg", thanks.qr.svg(thanks.pix_code(KEY, "N" * 25, "C" * 15, 9_999_999)))


class Build(unittest.TestCase):
    def test_nothing_set_gives_the_page_nothing(self):
        self.assertEqual(thanks.build({"card": "", "pix": {"key": ""}}), ({}, {}))

    def test_one_picture_per_amount_plus_the_open_one(self):
        pay, files = thanks.build({"pix": {"key": KEY, "name": "Shop", "city": "Town", "amounts": [990, 1990]}})
        self.assertEqual([p["cents"] for p in pay["pix"]], [990, 1990, None])
        self.assertEqual(sorted(files), ["pix-1990.svg", "pix-990.svg", "pix-open.svg"])

    def test_only_a_stripe_link_is_accepted_as_the_card_link(self):
        self.assertEqual(thanks.build({"card": "https://buy.stripe.com/abc123"})[0], {"card": "https://buy.stripe.com/abc123"})
        for bad in ("http://buy.stripe.com/abc", "https://evil.example/buy.stripe.com/abc", "javascript:alert(1)"):
            with self.assertRaises(ValueError):
                thanks.build({"card": bad})

    def test_main_writes_the_files(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "thanks.json"
            source.write_text(json.dumps({"card": "https://buy.stripe.com/x", "pix": {"key": KEY, "name": "Shop",
                              "city": "Town", "amounts": [500]}}), encoding="utf-8")
            self.assertEqual(thanks.main(["thanks", str(source), str(Path(folder) / "out")]), 0)
            pay = json.loads((Path(folder) / "out" / "pay.json").read_text(encoding="utf-8"))
            self.assertEqual(pay["card"], "https://buy.stripe.com/x")
            self.assertTrue((Path(folder) / "out" / "pix-500.svg").exists())


if __name__ == "__main__":
    unittest.main()
