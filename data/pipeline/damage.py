"""T-04: Copernicus road grading as sections, warnings and the unobserved road, plus sources.

Run from data/: python -m pipeline.damage
Inputs: the transportationL and areaOfInterestA layers of EMSR756 AOI18 GRA_PRODUCT and AOI19
GRA_MONIT01, the EMS product list (sensor and acquisition time), interim/places.json (names),
the road graph of T-06 (the road from Ladek-Zdroj to Klodzko).
Outputs: data/interim/damage.geojson and data/interim/sources.json.

A section is a run of touching Destroyed segments of one product. Segments touch when they
are at most TOUCH_M apart in EPSG:2180 (the EMS lines are digitised, so a shared end point can
be a few centimetres off). Damaged and Possibly damaged segments are warnings. Railways are
not roads and are left out.
"""

import ast

import geopandas as gpd
import networkx as nx
import numpy as np
import shapely
from pyproj import Transformer

from pipeline.common import (
    BASEMAP,
    EMS_PRODUCT_LIST,
    INTERIM,
    METRIC,
    TOWNS,
    WGS84,
    ems_layer,
    read_json,
    write_json,
)
from pipeline.places import ascii_name

TOUCH_M = 1.0
ROAD_TYPES = (
    "211-Highways, Streets and Roads",
    "214-Bridges, Elevated Highways, Tunnels and Subways",
)
WARNING_GRADES = ("Damaged", "Possibly damaged")

PROVIDER = "Copernicus Emergency Management Service"
PRODUCTS = [
    {"id": "ems-aoi19-gra-monit01", "aoi": 19, "product": "GRA_MONIT01", "monitoring": 1,
     "area": "AOI19 Stronie Slaskie", "label": "Grading, monitoring 1",
     "attribution": f"{PROVIDER} (© 2024 European Union), [EMSR756] Stronie Slaskie: Grading"},
    {"id": "ems-aoi18-gra", "aoi": 18, "product": "GRA_PRODUCT", "monitoring": 0,
     "area": "AOI18 Ladek Zdroj", "label": "Grading",
     "attribution": f"{PROVIDER} (© 2024 European Union), [EMSR756] Ladek Zdroj: Grading"},
]

# EMS road types as the UI names them when the line has no street name.
ROAD_LABELS = {"Main roads": "main road", "Local roads": "local road", "Tracks": "track",
               "Bridges and elevated highways": "bridge"}

TO_WGS84 = Transformer.from_crs(METRIC, WGS84, always_xy=True)


def sources_from_product_list(product_list) -> list[dict]:
    """The `sources` block: sensor and acquisition time come from the EMS product list."""
    activation = product_list["results"][0]
    by_key = {}
    for aoi in activation["aois"]:
        for product in aoi["products"]:
            if product["type"] == "GRA":
                by_key[(aoi["number"], product["monitoringNumber"])] = product
    sources = []
    for spec in PRODUCTS:
        product = by_key[(spec["aoi"], spec["monitoring"])]
        images = product["images"]
        images = ast.literal_eval(images) if isinstance(images, str) else images
        image = images[0]
        sources.append({
            "id": spec["id"], "provider": PROVIDER, "activation": activation["code"],
            "area": spec["area"], "product": spec["label"], "sensor": image["sensorName"],
            "acquired": image["acquisitionTime"], "attribution": spec["attribution"],
        })
    return sources


def read_segments(spec) -> gpd.GeoDataFrame:
    """Road segments of one product in EPSG:2180, one row per single LineString."""
    frame = gpd.read_file(ems_layer(spec["aoi"], spec["product"], "transportationL"),
                          encoding="utf-8")
    frame = frame[frame["obj_type"].isin(ROAD_TYPES)].explode(index_parts=False)
    frame = frame.to_crs(METRIC).reset_index(drop=True)
    frame["source_id"] = spec["id"]
    return frame


def group_touching(geometries, tolerance_m=TOUCH_M) -> list[list[int]]:
    """Indices of geometries grouped into runs that touch, directly or through each other."""
    tree = shapely.STRtree(geometries)
    left, right = tree.query(geometries, predicate="dwithin", distance=tolerance_m)
    graph = nx.Graph()
    graph.add_nodes_from(range(len(geometries)))
    graph.add_edges_from(zip(left.tolist(), right.tolist()))
    groups = [sorted(component) for component in nx.connected_components(graph)]
    return sorted(groups, key=lambda g: g[0])


def to_wgs84(geometry):
    return shapely.transform(geometry, lambda xy: np.column_stack(
        TO_WGS84.transform(xy[:, 0], xy[:, 1])))


def rounded(geometry, decimals=6) -> dict:
    mapping = shapely.geometry.mapping(shapely.set_precision(geometry, 10 ** -decimals))
    return {"type": mapping["type"], "coordinates": _round(mapping["coordinates"], decimals)}


def _round(value, decimals):
    if isinstance(value, (list, tuple)) and value and isinstance(value[0], (int, float)):
        return [round(v, decimals) for v in value]
    return [_round(v, decimals) for v in value]


# Where a section lies from its place, for the name: 8 compass directions.
DIRECTIONS = ("east", "north-east", "north", "north-west", "west", "south-west", "south",
              "south-east")
# A section further than this from its place says how far and in which direction.
AT_PLACE_M = 400
TYPE_PRIORITY = ("bridge", "main road", "local road", "track", "road")


def nearest_place(point_metric, places_metric) -> tuple[str, float, str]:
    """Name of the nearest place, distance in metres and compass direction from it."""
    names, xs, ys = places_metric
    distances = np.hypot(xs - point_metric.x, ys - point_metric.y)
    i = int(np.argmin(distances))
    angle = np.degrees(np.arctan2(point_metric.y - ys[i], point_metric.x - xs[i])) % 360
    return names[i], float(distances[i]), DIRECTIONS[int((angle + 22.5) // 45) % 8]


def named_roads():
    """Basemap roads with a name or number, and OSM bridges, in EPSG:2180, for lookups."""
    features = read_json(BASEMAP)["features"]
    frame = gpd.GeoDataFrame.from_features(features, crs=WGS84).to_crs(METRIC)
    named = [i for i, f in enumerate(features)
             if f["properties"].get("name") or f["properties"].get("ref")]
    labels = [ascii_name(features[i]["properties"].get("name")
                         or f"road {features[i]['properties']['ref']}") for i in named]
    bridges = [frame.geometry.iloc[i] for i, f in enumerate(features)
               if f["properties"].get("bridge")]
    return (shapely.STRtree([frame.geometry.iloc[i] for i in named]), labels,
            shapely.STRtree(bridges))


def carries_osm_bridge(geometry, roads, within_m=5.0) -> bool:
    """True when an OSM bridge lies along the section for at least half of its own length."""
    bridges = roads[2]
    for i in bridges.query(geometry, predicate="dwithin", distance=within_m):
        bridge = bridges.geometries[i]
        if bridge.length and bridge.intersection(geometry.buffer(within_m)).length >= (
                0.5 * bridge.length):
            return True
    return False


def osm_road_name(geometry, roads, within_m=5.0, share=0.5) -> str | None:
    """The name of the OSM road that runs along the section, not one that only passes by.

    The EMS lines are drawn on OSM of 22 September 2024, so the road a section belongs to lies
    within a few metres along most of its length; the nearest such road wins.
    """
    tree, labels = roads[0], roads[1]
    if not geometry.length:
        return None
    candidates = []
    for i in tree.query(geometry, predicate="dwithin", distance=within_m):
        road = tree.geometries[i]
        along = geometry.intersection(road.buffer(within_m)).length / geometry.length
        if along >= share:
            candidates.append((road.distance(geometry.centroid), labels[int(i)]))
    return min(candidates)[1] if candidates else None


def section_name(rows, place, osm_name: str | None = None, osm_bridge: bool = False) -> str:
    """For example "Stara Morawa, bridge" or "Stronie Slaskie, track 0.6 km south-east".

    `place` is (name, metres, direction) from nearest_place. The road is the most important
    EMS type of the section (bridge, main road, local road, track), or its street name.
    """
    name, metres, direction = place
    streets = [ascii_name(n) for n in rows["name"] if n and n != "Unknown"]
    if not streets and osm_name:
        streets = [osm_name]
    kinds = set(rows["simplified"].map(ROAD_LABELS).fillna("road"))
    if osm_bridge:
        kinds.add("bridge")
    kind = next(k for k in TYPE_PRIORITY if k in kinds)
    if kind == "bridge":
        road = "bridge" + (f" on {streets[0]}" if streets else "")
    else:
        road = streets[0] if streets else kind
    where = "" if metres <= AT_PLACE_M else f" {metres / 1000:.1f} km {direction}"
    return f"{name}, {road}{where}"


def build_sections(segments: gpd.GeoDataFrame, places_metric, roads=None) -> list[dict]:
    destroyed = segments[segments["damage_gra"] == "Destroyed"].reset_index(drop=True)
    sections = []
    for source_id in destroyed["source_id"].unique():
        rows = destroyed[destroyed["source_id"] == source_id].reset_index(drop=True)
        for group in group_touching(list(rows.geometry)):
            part = rows.iloc[group]
            merged = shapely.line_merge(shapely.union_all(list(part.geometry)))
            sections.append({
                "geometry_metric": merged,
                "length_m": float(part.geometry.length.sum()),
                "grade": "Destroyed",
                "source_id": source_id,
                "name": section_name(part, nearest_place(merged.centroid, places_metric),
                                     osm_road_name(merged, roads) if roads else None,
                                     carries_osm_bridge(merged, roads) if roads else False),
            })
    # North to south, so neighbouring ids are neighbours on the map.
    sections.sort(key=lambda s: (-s["geometry_metric"].centroid.y, s["geometry_metric"].centroid.x))
    seen = {}
    for index, section in enumerate(sections, start=1):
        section["id"] = f"s-{index:03d}"
        count = seen[section["name"]] = seen.get(section["name"], 0) + 1
        if count > 1:
            section["name"] = f"{section['name']} ({count})"
    return sections


def drawable(geometry_metric) -> bool:
    """True when every part keeps two distinct points at the output precision of 6 decimals."""
    output = rounded(to_wgs84(geometry_metric))
    parts = ([output["coordinates"]] if output["type"] == "LineString"
             else output["coordinates"])
    return bool(parts) and all(len({tuple(point) for point in part}) >= 2 for part in parts)


def build_warnings(segments: gpd.GeoDataFrame) -> list[dict]:
    rows = segments[segments["damage_gra"].isin(WARNING_GRADES)]
    # Two EMS lines in AOI19 are 3 mm long and collapse to one point at the output precision.
    rows = rows[rows.geometry.map(drawable).astype(bool)]
    order = rows.geometry.centroid
    rows = rows.assign(_y=-order.y, _x=order.x).sort_values(["_y", "_x"])
    return [{"id": f"w-{i:03d}", "grade": row["damage_gra"], "source_id": row["source_id"],
             "geometry_metric": row.geometry} for i, (_, row) in enumerate(rows.iterrows(), 1)]


def assessed_area():
    areas = [gpd.read_file(ems_layer(s["aoi"], s["product"], "areaOfInterestA")).to_crs(METRIC)
             for s in PRODUCTS]
    return shapely.union_all([g for frame in areas for g in frame.geometry])


def unobserved_road(graph, target, assessed_metric) -> dict:
    """The fastest road from Ladek-Zdroj to the hospital, without the part inside the areas."""
    from pipeline.graph import snap

    start, _ = snap(graph, *TOWNS["Ladek-Zdroj"])
    end, _ = snap(graph, target["lon"], target["lat"])
    path = nx.dijkstra_path(graph, start, end, weight="minutes")
    line = shapely.LineString([graph.nodes[n]["xy"] for n in path])
    outside = shapely.line_merge(line.difference(assessed_metric))
    return {"id": "u-01", "name": "Ladek-Zdroj to Klodzko", "label": "no observation",
            "geometry_metric": outside}


def feature(kind: str, item: dict) -> dict:
    properties = {k: v for k, v in item.items() if k != "geometry_metric"}
    properties["kind"] = kind
    if "length_m" in properties:
        properties["length_m"] = round(properties["length_m"])
    return {"type": "Feature", "properties": properties,
            "geometry": rounded(to_wgs84(item["geometry_metric"]))}


def build(graph=None):
    from pipeline.graph import load_graph

    graph = graph if graph is not None else load_graph()
    product_list = read_json(EMS_PRODUCT_LIST)
    sources = sources_from_product_list(product_list)
    segments = gpd.pd.concat([read_segments(spec) for spec in PRODUCTS], ignore_index=True)

    places = read_json(INTERIM / "places.json")
    to_metric = Transformer.from_crs(WGS84, METRIC, always_xy=True)
    xs, ys = to_metric.transform([p["lon"] for p in places], [p["lat"] for p in places])
    places_metric = ([p["name"] for p in places], np.asarray(xs), np.asarray(ys))

    sections = build_sections(segments, places_metric, named_roads())
    warnings = build_warnings(segments)
    unobserved = unobserved_road(graph, read_json(INTERIM / "target.json"), assessed_area())
    features = ([feature("section", s) for s in sections]
                + [feature("warning", w) for w in warnings]
                + [feature("unobserved", unobserved)])
    destroyed_m = float(segments.loc[segments["damage_gra"] == "Destroyed"].geometry.length.sum())
    return sources, {"type": "FeatureCollection", "features": features}, destroyed_m


def main() -> None:
    sources, damage, destroyed_m = build()
    write_json(INTERIM / "sources.json", sources)
    write_json(INTERIM / "damage.geojson", damage, compact=True)
    kinds = [f["properties"]["kind"] for f in damage["features"]]
    grades = [f["properties"].get("grade") for f in damage["features"]
              if f["properties"]["kind"] == "warning"]
    total = sum(f["properties"]["length_m"] for f in damage["features"]
                if f["properties"]["kind"] == "section")
    print(f"sections {kinds.count('section')} ({total} m; input Destroyed {destroyed_m:.0f} m), "
          f"warnings {kinds.count('warning')} (Damaged {grades.count('Damaged')}, "
          f"Possibly damaged {grades.count('Possibly damaged')}), unobserved "
          f"{kinds.count('unobserved')}")


if __name__ == "__main__":
    main()
