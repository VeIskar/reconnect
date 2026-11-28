"""T-03: the roads of the valley from OpenStreetMap, before the flood, as basemap.geojson.

Run from data/: python -m pipeline.basemap
Input: data/raw/osm/dolnoslaskie-240101.osm.pbf (Geofabrik, the last extract before the flood).
Output: data/processed/basemap.geojson, one LineString per OSM way, coordinates as stored in
OSM (7 decimals), so two ways connect only where they share an OSM node. A bridge shares no
node with the road below it, so it never connects to that road.
"""

import osmium

from pipeline.common import BASEMAP, OSM_EXTRACT, VALLEY_BBOX, write_json

# Public roads a car can use to reach the hospital. Tracks, service roads and paths are left
# out: their state after the flood is unknown and they would offer detours nobody can drive.
ROAD_CLASSES = (
    "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified",
    "residential", "living_street",
)


def in_bbox(lon: float, lat: float, bbox=VALLEY_BBOX) -> bool:
    return bbox[0] <= lon <= bbox[2] and bbox[1] <= lat <= bbox[3]


def road_feature(way) -> dict | None:
    road_class = way.tags.get("highway")
    if road_class not in ROAD_CLASSES:
        return None
    try:
        coordinates = [[round(n.lon, 7), round(n.lat, 7)] for n in way.nodes]
    except osmium.InvalidLocationError:
        return None
    if len(coordinates) < 2 or not any(in_bbox(lon, lat) for lon, lat in coordinates):
        return None
    properties = {"road_class": road_class, "osm_id": way.id}
    for key in ("name", "ref"):
        if key in way.tags:
            properties[key] = way.tags[key]
    if way.tags.get("bridge", "no") != "no":
        properties["bridge"] = True
    return {
        "type": "Feature",
        "properties": properties,
        "geometry": {"type": "LineString", "coordinates": coordinates},
    }


def read_roads(path=OSM_EXTRACT) -> list[dict]:
    processor = (
        osmium.FileProcessor(str(path))
        .with_locations()
        .with_filter(osmium.filter.KeyFilter("highway"))
    )
    roads = []
    for entity in processor:
        if entity.is_way():
            feature = road_feature(entity)
            if feature:
                roads.append(feature)
    roads.sort(key=lambda f: f["properties"]["osm_id"])
    return roads


def vertex_components(features) -> dict[tuple, int]:
    """Label every vertex with its connected set; lines join only at shared vertices."""
    parent: dict[tuple, tuple] = {}

    def find(v):
        root = v
        while parent[root] != root:
            root = parent[root]
        while parent[v] != root:
            parent[v], v = root, parent[v]
        return root

    for feature in features:
        vertices = [tuple(p) for p in feature["geometry"]["coordinates"]]
        for v in vertices:
            parent.setdefault(v, v)
        first = find(vertices[0])
        for v in vertices[1:]:
            parent[find(v)] = first
    labels: dict[tuple, int] = {}
    return {v: labels.setdefault(find(v), len(labels)) for v in parent}


def main() -> None:
    roads = read_roads()
    write_json(BASEMAP, {"type": "FeatureCollection", "features": roads}, compact=True)
    print(f"{BASEMAP.name}: {len(roads)} roads, {BASEMAP.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
