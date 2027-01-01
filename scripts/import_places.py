#!/usr/bin/env python3
"""Turn a KML export of the "Little Map O' Wealth" Google map into the game's place list.

Usage: import_places.py [--exclude names.txt] map.kml > backend/internal/game/content/places.json

Private places on the map stay off the board and out of this repository: list them, one name to a line as the map has it, in a file that is not
committed and pass it with --exclude.
"""
import argparse
import json
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET

NS = {"k": "http://www.opengis.net/kml/2.2"}
CATEGORIES = {
    "Restaurants": "restaurant",
    "Hotels & Resorts": "hotel",
    "Bars": "bar",
    "Member's Clubs": "club",
    "Harbours": "harbour",
    "Private Airports, Hangars & Helipads": "airfield",
    "Stores": "store",
    "Other Places": "landmark",
}  # AirBnB's is left out on purpose: private homes stay off the board.
EXCLUDED = {"Invisible House"}  # a dream, not a hotel
ADDED = [
    {"id": "estelle-manor", "name": "Estelle Manor", "category": "hotel", "lat": 51.7961, "lng": -1.4337},
]  # not on the map yet
RENAMED = {
    "5 The Piazza - Head for bathroom and knock on mirror": "5 The Piazza",
    "ITC Grand Bharat, Delhi NCR- LEED Platinum all suite luxury retreat": "ITC Grand Bharat",
    "Mr. White’s English Chophouse London Whitechapel": "Mr. White’s English Chophouse",
    "Hotel Maria Cristina, a Luxury Collection Hotel, San Sebastian": "Hotel Maria Cristina",
    "British Pullman, A Belmond Train, England": "British Pullman",
    "CLUB DE GOLF FINCA CORTESIN": "Finca Cortesin Golf Club",
    "Langdale Chase Hotel.": "Langdale Chase Hotel",
}


def slug(text):
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")


def bare(text):
    """Letters and digits alone, without accents or capitals, which is how the maps' baker compares names too."""
    return "".join(each for each in unicodedata.normalize("NFKD", text).casefold() if each.isalnum())


def places(root, excluded, private=()):
    seen = set()
    for folder in root.iter(f"{{{NS['k']}}}Folder"):
        category = CATEGORIES.get(folder.findtext("k:name", "", NS).strip())
        for mark in folder.findall("k:Placemark", NS) if category else []:
            raw = mark.findtext("k:name", "", NS).strip()
            name = re.sub(r", (A|a) Belmond Hotel.*$", "", RENAMED.get(raw, raw))
            if raw in excluded or slug(name) in seen or any(secret in bare(text) for secret in private for text in (raw, name)):
                continue
            seen.add(slug(name))
            lng, lat = mark.findtext(".//k:coordinates", "", NS).strip().split(",")[:2]
            place = {"id": slug(name), "name": name, "category": category,
                     "lat": round(float(lat), 4), "lng": round(float(lng), 4)}
            note = mark.findtext("k:description", "", NS)
            if stars := re.search(r"(\d) Michelin", note):
                place["michelin"] = int(stars.group(1))
            elif "knock on the mirror" in note:
                place["note"] = "Knock on the mirror to get in."
            yield place
    yield from ADDED


def names_in(lines):
    """The names on the private list with the line that each is on, which may have a latitude and a longitude behind them, and lines that only allow a name.

    A position that cannot be read stops it, as the name would never be found with that behind it. Only the number of the line is told."""
    names = {}
    for n, line in enumerate(lines, 1):
        line = line.strip()
        if not line or re.match(r"allowed:", line, re.I):
            continue
        name, lat, lng = re.fullmatch(r"(.*?)(?:,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?))?", line).groups()
        if re.search(r"\d\.\d|°|\d,\d+\D+\d+,\d+\D*$", name) or (lat and (not name.strip() or abs(float(lat)) > 90 or abs(float(lng)) > 180)):
            sys.exit(f"Line {n} of the private list has a position that cannot be read. Write a name, a latitude and a longitude, with commas between")
        if not bare(name):
            sys.exit(f"Line {n} of the private list has no name")
        names.setdefault(bare(name), n)
    return names


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("map")
    parser.add_argument("--exclude", type=argparse.FileType(encoding="utf-8-sig"))  # Windows puts a mark before the first name
    args = parser.parse_args()
    private = names_in(args.exclude) if args.exclude else {}
    if args.exclude and not private:
        sys.exit("The private list has no name in it, so nothing would be kept out")
    root = ET.parse(args.map).getroot()
    json.dump(list(places(root, EXCLUDED, private)), sys.stdout, ensure_ascii=False, indent=1)
    print()
    on_map = [bare(mark.findtext("k:name", "", NS)) for mark in root.iter(f"{{{NS['k']}}}Placemark")]
    idle = [str(n) for secret, n in private.items() if not any(secret in name for name in on_map)]
    if idle:  # by name alone, so a place that the map calls something else is not found
        print(f"Nothing on the map has the name on line {', '.join(idle)} of the private list. Is it spelt as it is there?", file=sys.stderr)
