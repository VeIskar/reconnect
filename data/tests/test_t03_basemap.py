"""T-03: the basemap holds the real roads of the valley in the shape of SPEC "Data contract"."""

import json
import math

import pytest

from pipeline.basemap import ROAD_CLASSES, vertex_components
from pipeline.common import BASEMAP, TOWNS


def line(*points):
    return {
        "type": "Feature",
        "properties": {"road_class": "residential"},
        "geometry": {"type": "LineString", "coordinates": [list(p) for p in points]},
    }


def test_lines_that_share_a_vertex_are_one_component():
    roads = [line((0, 0), (1, 0)), line((1, 0), (2, 0))]

    components = vertex_components(roads)

    assert components[(0, 0)] == components[(2, 0)]


def test_a_bridge_crossing_a_road_without_a_shared_vertex_stays_apart():
    road_below = line((0, 0), (2, 0))
    bridge = line((1, -1), (1, 1))

    components = vertex_components([road_below, bridge])

    assert components[(0, 0)] != components[(1, -1)]


@pytest.fixture(scope="module")
def basemap():
    assert BASEMAP.exists(), "run: python -m pipeline.basemap"
    return json.loads(BASEMAP.read_text(encoding="utf-8"))


def test_every_feature_is_a_classified_linestring_in_wgs84(basemap):
    assert basemap["type"] == "FeatureCollection"
    assert len(basemap["features"]) > 1000
    for feature in basemap["features"]:
        assert feature["geometry"]["type"] == "LineString"
        assert feature["properties"]["road_class"] in ROAD_CLASSES
        for lon, lat in feature["geometry"]["coordinates"]:
            # The valley in lon, lat order: a swapped pair or a metric CRS falls outside.
            assert 16.0 < lon < 17.5 and 50.0 < lat < 50.7


def nearest_vertex(components, lon, lat):
    scale = math.cos(math.radians(lat))
    vertex = min(components, key=lambda v: ((v[0] - lon) * scale) ** 2 + (v[1] - lat) ** 2)
    distance_m = math.hypot((vertex[0] - lon) * scale, vertex[1] - lat) * 111_320
    return vertex, distance_m


def test_one_connected_set_of_roads_joins_the_three_towns(basemap):
    components = vertex_components(basemap["features"])

    found = {}
    for town, (lon, lat) in TOWNS.items():
        vertex, distance_m = nearest_vertex(components, lon, lat)
        assert distance_m < 300, (town, distance_m)
        found[town] = components[vertex]

    assert len(set(found.values())) == 1, found
