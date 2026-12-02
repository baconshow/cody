"""The thank-you box of the landing page, made when the site is published (.github/workflows/pages.yml).

Reads site/thanks.json (who receives, the Pix amounts, the card link) and writes into site/thanks/:

    pay.json          what the page reads: the card link and, per Pix amount, the code to copy and its picture
    pix-<cents>.svg   one QR code per amount; pix-open.svg lets the payer type the amount in the bank app

A static Pix code is plain text in the EMV format the Banco Central publishes (the "BR Code"): tagged fields, then a
CRC-16. No payment service takes part, so the page needs no server and no key. An empty Pix key or card link writes
nothing for that side, and the page keeps its "soon" button.

    python tools/thanks.py site/thanks.json site/thanks
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from cody import qr  # noqa: E402  (the repository's own encoder: no web service draws the code)

GUI = "br.gov.bcb.pix"
NAME_MAX, CITY_MAX, KEY_MAX = 25, 15, 77
CARD = re.compile(r"https://(buy\.stripe\.com|donate\.stripe\.com)/[A-Za-z0-9_\-/]+")


def crc16(text: str) -> str:
    """CRC-16/CCITT-FALSE, the one the BR Code asks for, as four hex digits."""
    crc = 0xFFFF
    for byte in text.encode("utf-8"):
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if crc & 0x8000 else (crc << 1) & 0xFFFF
    return f"{crc:04X}"


def field(tag: str, value: str) -> str:
    if not 0 < len(value) <= 99:
        raise ValueError(f"field {tag} needs 1 to 99 characters")
    return f"{tag}{len(value):02d}{value}"


def plain(text: str, limit: int) -> str:
    """Bank apps read only unaccented capitals here."""
    flat = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    flat = re.sub(r"[^A-Za-z0-9 ]", "", flat).upper().strip()
    if not flat:
        raise ValueError("name and city cannot be empty")
    return flat[:limit].strip()


def pix_code(key: str, name: str, city: str, cents: int | None = None) -> str:
    """The "copia e cola" text of a static Pix. cents=None leaves the amount to the payer."""
    key = key.strip()
    if not key or len(key) > KEY_MAX or re.search(r"\s", key):
        raise ValueError("the Pix key is missing or malformed")
    if cents is not None and not 0 < cents < 100_000_00:
        raise ValueError("amount out of range")
    parts = [field("00", "01"), field("26", field("00", GUI) + field("01", key)), field("52", "0000"),
             field("53", "986")]
    if cents is not None:
        parts.append(field("54", f"{cents // 100}.{cents % 100:02d}"))
    parts += [field("58", "BR"), field("59", plain(name, NAME_MAX)), field("60", plain(city, CITY_MAX)),
              field("62", field("05", "***")), "6304"]
    body = "".join(parts)
    return body + crc16(body)


def build(config: dict) -> tuple[dict, dict[str, str]]:
    """(what the page reads, {file name: svg}) from the settings in site/thanks.json."""
    pay: dict = {}
    files: dict[str, str] = {}
    card = str(config.get("card", "")).strip()
    if card:
        if not CARD.fullmatch(card):
            raise ValueError("the card link must be a Stripe payment link")
        pay["card"] = card
    pix = config.get("pix") or {}
    key = str(pix.get("key", "")).strip()
    if key:
        amounts = [int(a) for a in pix.get("amounts", [])] + [None]
        pay["pix"] = []
        for cents in amounts:
            name = f"pix-{cents if cents is not None else 'open'}.svg"
            code = pix_code(key, pix["name"], pix["city"], cents)
            files[name] = qr.svg(code)
            pay["pix"].append({"cents": cents, "code": code, "image": name})
    return pay, files


def main(argv: list[str]) -> int:
    source, target = Path(argv[1]), Path(argv[2])
    pay, files = build(json.loads(source.read_text(encoding="utf-8")))
    target.mkdir(parents=True, exist_ok=True)
    (target / "pay.json").write_text(json.dumps(pay), encoding="utf-8")
    for name, content in files.items():
        (target / name).write_text(content, encoding="utf-8")
    print(f"thanks: card={'card' in pay} pix={len(pay.get('pix', []))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
