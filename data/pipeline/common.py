"""Paths, coordinate systems and small helpers shared by every pipeline step."""

import hashlib
import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent
RAW = DATA_DIR / "raw"
INTERIM = DATA_DIR / "interim"
PROCESSED = DATA_DIR / "processed"
FIXTURES = DATA_DIR / "fixtures"

# Coordinates are stored in WGS 84; lengths and drive times are measured in the Polish CS92.
WGS84 = "EPSG:4326"
METRIC = "EPSG:2180"

# The road network kept for the valley: Stronie Slaskie, Ladek-Zdroj, Klodzko and the roads
# around them that a detour could use (Bystrzyca Klodzka, Zloty Stok). lon_min, lat_min,
# lon_max, lat_max.
VALLEY_BBOX = (16.50, 50.15, 17.10, 50.52)

# Town centres used as anchors in tests and for the "no observation" road: lon, lat of the
# OpenStreetMap place=town nodes in the 2024-01-01 extract, rounded to 4 decimals.
TOWNS = {
    "Stronie Slaskie": (16.8737, 50.2916),
    "Ladek-Zdroj": (16.8726, 50.3458),
    "Klodzko": (16.6552, 50.4387),
}

OSM_EXTRACT = RAW / "osm" / "dolnoslaskie-240101.osm.pbf"
EMS_PRODUCT_LIST = RAW / "ems" / "EMSR756-activations.json"
GHSL_TILE = RAW / "ghsl" / "GHS_POP_E2020_GLOBE_R2023A_54009_100_V1_0_R4_C20.tif"

BASEMAP = PROCESSED / "basemap.geojson"
SCENARIO = PROCESSED / "scenario.json"


def ems_dir(aoi: int, product: str) -> Path:
    return RAW / "ems" / f"EMSR756_AOI{aoi}_{product}_v1"


def ems_layer(aoi: int, product: str, layer: str) -> Path:
    return ems_dir(aoi, product) / f"EMSR756_AOI{aoi}_{product}_{layer}_v1.shp"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def write_json(path: Path, document, compact: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if compact:
        text = json.dumps(document, ensure_ascii=False, separators=(",", ":"))
    else:
        text = json.dumps(document, ensure_ascii=False, indent=2)
    path.write_text(text + "\n", encoding="utf-8")


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))
