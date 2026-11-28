"""T-04: Copernicus grading as sections, warnings and the unobserved road, with sources."""

import json

import pytest
import shapely
from pyproj import Transformer

from pipeline.common import INTERIM, METRIC, WGS84
from pipeline.damage import group_touching, sources_from_product_list

# Destroyed road segments in the two input products, measured in EPSG:2180 from the EMS
# transportationL layers (2026-11-28): AOI18 GRA_PRODUCT 419.3 m (4 segments), AOI19
# GRA_MONIT01 4,395.0 m (113 segments). No railway segment is Destroyed.
INPUT_DESTROYED_M = 419.3 + 4395.0


def test_touching_segments_form_one_run_and_a_distant_one_stays_apart():
    a = shapely.LineString([(0, 0), (10, 0)])
    b = shapely.LineString([(10, 0), (20, 0)])
    c = shapely.LineString([(20.5, 0), (30, 0)])  # 0.5 m gap: digitised end points
    d = shapely.LineString([(100, 0), (110, 0)])

    assert group_touching([a, b, c, d]) == [[0, 1, 2], [3]]


def test_a_section_takes_the_name_of_the_road_it_runs_along_not_of_a_parallel_one():
    from pipeline.damage import osm_road_name

    section = shapely.LineString([(0, 0), (40, 0)])
    along = shapely.LineString([(-10, 1), (60, 1)])
    parallel = shapely.LineString([(-10, 7), (60, 7)])  # a main road 7 m away
    roads = (shapely.STRtree([parallel, along]), ["road 392", "Polna"], shapely.STRtree([]))

    assert osm_road_name(section, roads) == "Polna"
    assert osm_road_name(section, (shapely.STRtree([parallel]), ["road 392"])) is None


def test_a_section_name_says_its_most_important_road_type_and_where_it_lies():
    import pandas as pd

    from pipeline.damage import section_name

    rows = pd.DataFrame({"name": ["Unknown", "Unknown"], "simplified": ["Tracks", "Local roads"]})

    assert section_name(rows, ("Stronie Slaskie", 120.0, "east")) == "Stronie Slaskie, local road"
    assert (section_name(rows, ("Stronie Slaskie", 640.0, "south-east"))
            == "Stronie Slaskie, local road 0.6 km south-east")
    assert section_name(rows, ("Stara Morawa", 10.0, "north"), osm_bridge=True) == (
        "Stara Morawa, bridge")


def test_sources_take_sensor_and_time_from_the_product_list():
    product_list = {"results": [{"code": "EMSR756", "aois": [
        {"number": 19, "products": [
            {"type": "GRA", "monitoringNumber": 0, "images": "[{'sensorName': 'WorldView-3', "
             "'acquisitionTime': '2024-09-23T09:44:00'}]"},
            {"type": "GRA", "monitoringNumber": 1, "images": "[{'sensorName': 'GeoEye-1', "
             "'acquisitionTime': '2024-09-25T09:59:00'}]"}]},
        {"number": 18, "products": [
            {"type": "DEL", "monitoringNumber": 0, "images": "[]"},
            {"type": "GRA", "monitoringNumber": 0, "images": [
                {"sensorName": "GeoEye-1", "acquisitionTime": "2024-09-25T09:59:00"}]}]},
    ]}]}

    sources = {s["id"]: s for s in sources_from_product_list(product_list)}

    assert sources["ems-aoi19-gra-monit01"]["sensor"] == "GeoEye-1"
    assert sources["ems-aoi19-gra-monit01"]["acquired"] == "2024-09-25T09:59:00"
    assert sources["ems-aoi18-gra"]["activation"] == "EMSR756"


@pytest.fixture(scope="module")
def damage():
    path = INTERIM / "damage.geojson"
    assert path.exists(), "run: python -m pipeline.damage"
    features = json.loads(path.read_text(encoding="utf-8"))["features"]
    by_kind = {}
    for f in features:
        by_kind.setdefault(f["properties"]["kind"], []).append(f)
    return by_kind


def metric(feature):
    to_metric = Transformer.from_crs(WGS84, METRIC, always_xy=True)
    geometry = shapely.geometry.shape(feature["geometry"])
    return shapely.transform(geometry, lambda xy: __import__("numpy").column_stack(
        to_metric.transform(xy[:, 0], xy[:, 1])))


def test_no_two_sections_touch(damage):
    sections = [metric(f) for f in damage["section"]]
    tree = shapely.STRtree(sections)
    left, right = tree.query(sections, predicate="dwithin", distance=1.0)

    pairs = [(a, b) for a, b in zip(left.tolist(), right.tolist()) if a != b]
    assert pairs == []


def test_sections_keep_the_length_of_the_destroyed_input_within_1_percent(damage):
    total = sum(f["properties"]["length_m"] for f in damage["section"])

    assert abs(total - INPUT_DESTROYED_M) <= 0.01 * INPUT_DESTROYED_M, total


def test_every_section_and_warning_names_a_known_source(damage):
    sources = json.loads((INTERIM / "sources.json").read_text(encoding="utf-8"))
    source_ids = {s["id"] for s in sources}

    assert source_ids == {"ems-aoi19-gra-monit01", "ems-aoi18-gra"}
    for f in damage["section"] + damage["warning"]:
        assert f["properties"]["source_id"] in source_ids, f["properties"]["id"]
    for source in sources:
        assert source["sensor"] and source["acquired"].startswith("2024-09-")


def test_grades_and_labels_follow_the_rules(damage):
    assert {f["properties"]["grade"] for f in damage["section"]} == {"Destroyed"}
    assert {f["properties"]["grade"] for f in damage["warning"]} == {"Damaged", "Possibly damaged"}
    ids = [f["properties"]["id"] for f in damage["section"] + damage["warning"]]
    assert len(ids) == len(set(ids))
    names = [f["properties"]["name"] for f in damage["section"]]
    assert len(names) == len(set(names))


def test_the_unobserved_road_lies_outside_the_assessed_areas(damage):
    from test_t05_places import AOI18, AOI19

    [road] = damage["unobserved"]
    assert road["properties"]["label"] == "no observation"
    line = shapely.geometry.shape(road["geometry"])
    assert line.length > 0
    # Simplified AOI outlines: allow a sliver of 0.5% where the outlines differ.
    inside = line.intersection(shapely.union_all([AOI18, AOI19])).length
    assert inside <= 0.005 * line.length


def test_a_warning_too_short_to_draw_is_dropped():
    import geopandas as gpd

    from pipeline.damage import build_warnings

    x, y = Transformer.from_crs(WGS84, METRIC, always_xy=True).transform(16.87, 50.29)
    sliver = shapely.LineString([(x, y), (x + 0.003, y)])  # 3 mm, as two EMS lines in AOI19
    road = shapely.LineString([(x, y + 50), (x + 5, y + 50)])
    frame = gpd.GeoDataFrame({"damage_gra": ["Damaged", "Damaged"], "source_id": ["s", "s"]},
                             geometry=[sliver, road], crs=METRIC)

    [kept] = build_warnings(frame)
    assert kept["id"] == "w-001"
    assert kept["geometry_metric"].equals(road)


def test_every_line_has_at_least_two_distinct_points(damage):
    for kind, features in damage.items():
        for f in features:
            geometry = f["geometry"]
            parts = ([geometry["coordinates"]] if geometry["type"] == "LineString"
                     else geometry["coordinates"])
            for part in parts:
                assert len({tuple(point) for point in part}) >= 2, (kind, f["properties"]["id"])
