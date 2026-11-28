"""T-05: settled places of the valley with estimated residents, and the target hospital.

Run from data/: python -m pipeline.places
Inputs: the OSM extract (municipality boundaries, place nodes) and the GHS-POP R2023A tile
R4_C20 (epoch 2020, 100 m, World Mollweide). Outputs: data/interim/places.json and
data/interim/target.json.

The valley is the two municipalities the assessed areas lie in: gmina Stronie Slaskie (TERYT
0208133) and gmina Ladek-Zdroj (0208083). Every populated GHSL cell whose centre lies in them
goes to the nearest place node; a place's residents are the sum, rounded to 10.
"""

import math
import unicodedata

import numpy as np
import osmium
import rasterio
import rasterio.transform
import rasterio.windows
import shapely
from pyproj import Transformer

from pipeline.common import GHSL_TILE, INTERIM, METRIC, OSM_EXTRACT, WGS84, write_json

VALLEY_MUNICIPALITIES = {"0208133": "gmina Stronie Slaskie", "0208083": "gmina Ladek-Zdroj"}
PLACE_TYPES = ("town", "village", "hamlet")
GHSL_CRS = "ESRI:54009"
GHSL_NODATA = -200

# Curated by hand (2026-11-28): the district hospital of Klodzko, operated by Zespol Opieki
# Zdrowotnej w Klodzku, ul. Szpitalna 1a, with a hospital emergency department (SOR, per
# web search summaries; its state on 23 to 26 September 2024 is to be confirmed).
# Position: OSM node 4291813749 (amenity=hospital, "Szpital Powiatowy").
TARGET = {
    "id": "hospital-klodzko",
    "name": "District hospital, Klodzko",
    "lon": 16.66048,
    "lat": 50.45558,
    "osm_node": 4291813749,
}

POLISH = str.maketrans({"ł": "l", "Ł": "L"})


def ascii_name(name: str) -> str:
    """Place names without diacritics, as the UI shows them (Stronie Śląskie -> Stronie Slaskie)."""
    folded = unicodedata.normalize("NFKD", name.translate(POLISH))
    return "".join(c for c in folded if not unicodedata.combining(c))


def round_to_10(value: float) -> int:
    """Half up: 15 gives 20, 14.9 gives 10."""
    return math.floor(float(value) / 10 + 0.5) * 10


def read_valley_and_places(path=OSM_EXTRACT):
    """Return the valley (shapely geometry in WGS 84) and the place nodes inside it."""
    wkb = osmium.geom.WKBFactory()
    municipalities = []
    processor = osmium.FileProcessor(str(path)).with_areas(
        osmium.filter.TagFilter(("boundary", "administrative"))
    )
    for entity in processor:
        if entity.is_area() and entity.tags.get("teryt:terc") in VALLEY_MUNICIPALITIES:
            municipalities.append(shapely.from_wkb(bytes.fromhex(wkb.create_multipolygon(entity))))
    if len(municipalities) != len(VALLEY_MUNICIPALITIES):
        raise RuntimeError(f"found {len(municipalities)} of the valley municipalities")
    valley = shapely.union_all(municipalities)

    places = []
    processor = osmium.FileProcessor(str(path), osmium.osm.NODE).with_filter(
        osmium.filter.KeyFilter("place")
    )
    for node in processor:
        if node.tags.get("place") in PLACE_TYPES and "name" in node.tags:
            lon, lat = node.location.lon, node.location.lat
            if shapely.contains_xy(valley, lon, lat):
                places.append({"name": node.tags["name"], "osm_node": node.id,
                               "type": node.tags["place"], "lon": lon, "lat": lat})
    return valley, places


def read_cells(valley_wgs84, tile=GHSL_TILE):
    """Populated GHSL cells with their centre inside the valley: x, y (EPSG:2180), residents."""
    to_ghsl = Transformer.from_crs(WGS84, GHSL_CRS, always_xy=True)
    to_metric = Transformer.from_crs(GHSL_CRS, METRIC, always_xy=True)
    valley_ghsl = shapely.transform(valley_wgs84, lambda xy: np.column_stack(
        to_ghsl.transform(xy[:, 0], xy[:, 1])))
    with rasterio.open(tile) as raster:
        window = rasterio.windows.from_bounds(*valley_ghsl.bounds, transform=raster.transform)
        window = window.round_offsets().round_lengths()
        values = raster.read(1, window=window)
        transform = raster.window_transform(window)
    rows, cols = np.indices(values.shape)
    xs, ys = rasterio.transform.xy(transform, rows.ravel(), cols.ravel())
    xs, ys, values = np.asarray(xs), np.asarray(ys), values.ravel().astype(float)
    inside = shapely.contains_xy(valley_ghsl, xs, ys)
    keep = inside & populated(values)
    mx, my = to_metric.transform(xs[keep], ys[keep])
    return np.asarray(mx), np.asarray(my), values[keep]


def populated(values: np.ndarray) -> np.ndarray:
    """Cells that hold residents; the nodata value -200 and empty cells hold none."""
    return (values != GHSL_NODATA) & (values > 0)


def assign_to_nearest(cell_x, cell_y, residents, place_x, place_y) -> np.ndarray:
    """Sum the residents of every cell into the nearest place (Euclidean, in metres)."""
    totals = np.zeros(len(place_x))
    for start in range(0, len(cell_x), 50_000):
        cx = cell_x[start:start + 50_000, None]
        cy = cell_y[start:start + 50_000, None]
        nearest = np.argmin((cx - place_x[None, :]) ** 2 + (cy - place_y[None, :]) ** 2, axis=1)
        np.add.at(totals, nearest, residents[start:start + 50_000])
    return totals


def build():
    valley, nodes = read_valley_and_places()
    to_metric = Transformer.from_crs(WGS84, METRIC, always_xy=True)
    px, py = to_metric.transform([n["lon"] for n in nodes], [n["lat"] for n in nodes])
    cx, cy, cell_residents = read_cells(valley)
    totals = assign_to_nearest(cx, cy, cell_residents, np.asarray(px), np.asarray(py))

    rows = sorted(zip(nodes, totals), key=lambda pair: ascii_name(pair[0]["name"]))
    names = [ascii_name(node["name"]) for node, _ in rows]
    places = []
    for index, (node, total) in enumerate(rows, start=1):
        name = ascii_name(node["name"])
        # Two places of one name (a village and a hamlet of it): the hamlet says so.
        if names.count(name) > 1 and node["type"] == "hamlet":
            name = f"{name} (hamlet)"
        places.append({
            "id": f"p-{index:03d}",
            "name": name,
            "residents": round_to_10(total),
            "lon": round(node["lon"], 5),
            "lat": round(node["lat"], 5),
            "osm_node": node["osm_node"],
            "type": node["type"],
        })
    return places, float(cell_residents.sum())


def main() -> None:
    places, cell_total = build()
    write_json(INTERIM / "places.json", places)
    write_json(INTERIM / "target.json", TARGET)
    print(f"places.json: {len(places)} places, {sum(p['residents'] for p in places)} residents "
          f"(GHSL cells in the valley: {cell_total:.0f})")


if __name__ == "__main__":
    main()
