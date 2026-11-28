"""T-07: drive minutes after the flood, if_rebuilt, score and rank, and scenario.json."""

import json

import pytest
import shapely

from pipeline.common import INTERIM, SCENARIO
from pipeline.graph import anchor, build_graph
from pipeline.scenario import EdgeIndex, compute, mean_half_up, rebuilt_effect, score, summarise

# A hand-made valley (lon, lat). T is the hospital. Village V1 sits behind two breaks in a row
# (s-a, s-b) on its only road; V2 has a slow detour around the break s-c.
#
#   V1 --s-a-- J1 --s-b-- J2 ---------- T
#                                       |
#   V2 --s-c-- J3 ----------------------+
#     \_______ slow residential detour _/
T = (16.70, 50.40)
J2 = (16.69, 50.40)
J1 = (16.68, 50.40)
V1 = (16.67, 50.40)
J3 = (16.69, 50.39)
V2 = (16.68, 50.39)
D = (16.69, 50.38)


def road(road_class, *points, osm_id):
    return {"type": "Feature", "properties": {"road_class": road_class, "osm_id": osm_id},
            "geometry": {"type": "LineString", "coordinates": [list(p) for p in points]}}


@pytest.fixture
def valley():
    graph = build_graph([
        road("secondary", V1, J1, osm_id=1),
        road("secondary", J1, J2, osm_id=2),
        road("secondary", J2, T, osm_id=3),
        road("secondary", V2, J3, osm_id=4),
        road("secondary", J3, T, osm_id=5),
        road("residential", V2, D, T, osm_id=6),
    ])
    places = [
        {"id": "p-1", "name": "V1", "residents": 100, "lon": V1[0], "lat": V1[1]},
        {"id": "p-2", "name": "V2", "residents": 50, "lon": V2[0], "lat": V2[1]},
        {"id": "p-3", "name": "T", "residents": 30, "lon": J2[0], "lat": J2[1]},
    ]
    target_node, _, anchors = anchor(graph, places, {"lon": T[0], "lat": T[1]})
    return graph, target_node, anchors, places


def run(valley, section_edges):
    from pipeline.scenario import minutes_at

    graph, target_node, anchors, places = valley
    before = minutes_at(graph, target_node, anchors, frozenset())
    rows = [dict(p, minutes_before=before[p["id"]]) for p in places]
    return compute(graph, target_node, anchors, rows, section_edges)


SECTIONS = {
    "s-a": {frozenset((V1, J1))},
    "s-b": {frozenset((J1, J2))},
    "s-c": {frozenset((V2, J3))},
}


def test_with_no_section_closed_the_summary_is_all_zeros(valley):
    result = run(valley, {})

    assert result["summary"] == {"residents_longer_drive": 0, "extra_minutes_mean": 0,
                                 "residents_no_road_access": 0}
    assert {p["access"] for p in result["places"]} == {"unchanged"}


def test_a_place_with_no_route_has_access_none_and_no_minutes(valley):
    result = run(valley, SECTIONS)
    by_id = {p["id"]: p for p in result["places"]}

    assert by_id["p-1"]["access"] == "none" and by_id["p-1"]["minutes_after"] is None
    assert by_id["p-2"]["access"] == "longer"
    assert by_id["p-3"]["access"] == "unchanged"
    # V1 is left out of every minutes figure: the mean is V2's extra minutes alone.
    extra = by_id["p-2"]["minutes_after"] - by_id["p-2"]["minutes_before"]
    assert result["summary"] == {"residents_longer_drive": 50, "extra_minutes_mean": extra,
                                 "residents_no_road_access": 100}


def test_if_rebuilt_reopens_one_section_and_keeps_the_others_closed(valley):
    result = run(valley, SECTIONS)
    by_id = {s["id"]: s for s in result["sections"]}
    v2 = {p["id"]: p for p in result["places"]}["p-2"]

    # Two breaks in a row: reopening one of them alone restores nobody.
    assert by_id["s-a"]["if_rebuilt"]["residents_access_restored"] == 0
    assert by_id["s-b"]["if_rebuilt"]["residents_access_restored"] == 0
    assert by_id["s-c"]["if_rebuilt"] == {
        "residents_shorter_drive": 50,
        "minutes_saved_mean": v2["minutes_after"] - v2["minutes_before"],
        "residents_access_restored": 0,
    }
    assert by_id["s-c"]["place_ids"] == ["p-2"]


def test_score_counts_a_restored_resident_as_60_minutes():
    effect = {"residents_shorter_drive": 620, "minutes_saved_mean": 14,
              "residents_access_restored": 60}

    assert score(effect) == 12_280  # the worked example of SPEC "Data contract"


def test_rank_starts_at_1_has_no_gaps_and_follows_the_score(valley):
    sections = dict(SECTIONS, **{"s-d": set()})  # a section on no routable road
    result = run(valley, sections)
    ranked = sorted(result["sections"], key=lambda s: s["rank"])

    assert [s["rank"] for s in ranked] == list(range(1, len(ranked) + 1))
    scores = [s["score"] for s in ranked]
    assert scores == sorted(scores, reverse=True)
    assert ranked[0]["id"] == "s-c"


def test_means_round_half_up_in_whole_minutes():
    assert [mean_half_up(25, 2), mean_half_up(24, 2), mean_half_up(0, 0)] == [13, 12, 0]


def test_an_edge_that_only_crosses_a_section_stays_open():
    graph = build_graph([road("secondary", (16.70, 50.40), (16.702, 50.40), osm_id=1),
                         road("secondary", (16.701, 50.3995), (16.701, 50.4005), osm_id=2)])
    from pipeline.scenario import to_metric

    section = to_metric(shapely.LineString([(16.7003, 50.40), (16.7017, 50.40)]))

    matched = EdgeIndex(graph).match(section)

    assert matched == {frozenset(((16.70, 50.40), (16.702, 50.40)))}


@pytest.fixture(scope="module")
def scenario():
    assert SCENARIO.exists(), "run: python -m pipeline.scenario"
    return json.loads(SCENARIO.read_text(encoding="utf-8"))


def test_the_scenario_file_has_the_shape_of_the_field_contract(scenario):
    assert set(scenario) == {"scenario", "target", "sources", "summary", "places", "sections",
                             "warnings", "unobserved", "repair_plans"}
    damage = json.loads((INTERIM / "damage.geojson").read_text(encoding="utf-8"))["features"]
    kinds = [f["properties"]["kind"] for f in damage]
    assert len(scenario["sections"]) == kinds.count("section")
    assert len(scenario["warnings"]) == kinds.count("warning")
    source_ids = {s["id"] for s in scenario["sources"]}
    place_ids = {p["id"] for p in scenario["places"]}
    for place in scenario["places"]:
        assert place["access"] in {"unchanged", "longer", "none"}
        assert (place["minutes_after"] is None) == (place["access"] == "none")
        if place["access"] == "longer":
            assert place["minutes_after"] > place["minutes_before"]
    for section in scenario["sections"]:
        assert section["grade"] == "Destroyed" and section["source_id"] in source_ids
        assert set(section["place_ids"]) <= place_ids
        assert set(section["if_rebuilt"]) == {"residents_shorter_drive", "minutes_saved_mean",
                                              "residents_access_restored"}


def test_the_scenario_summary_and_rank_follow_the_rules(scenario):
    places = scenario["places"]
    longer = [p for p in places if p["access"] == "longer"]
    residents = sum(p["residents"] for p in longer)
    extra = sum(p["residents"] * (p["minutes_after"] - p["minutes_before"]) for p in longer)

    assert scenario["summary"] == {
        "residents_longer_drive": residents,
        "extra_minutes_mean": mean_half_up(extra, residents),
        "residents_no_road_access": sum(p["residents"] for p in places if p["access"] == "none"),
    }
    ranks = [s["rank"] for s in scenario["sections"]]
    assert ranks == list(range(1, len(ranks) + 1))
    scores = [score(s["if_rebuilt"]) for s in scenario["sections"]]
    assert scores == sorted(scores, reverse=True)


# Rules pinned on plain rows, without a graph.
def place(pid, residents, before, after, access):
    return {"id": pid, "residents": residents, "minutes_before": before, "minutes_after": after,
            "access": access}


def test_extra_minutes_mean_weighs_every_place_by_its_residents_and_rounds_half_up():
    # (10 x 2 + 30 x 4) / 40 = 3.5, so 4; a plain mean per place would give 3.
    places = [place("a", 10, 10, 12, "longer"), place("b", 30, 20, 24, "longer"),
              place("c", 500, 30, None, "none"), place("d", 70, 5, 5, "unchanged")]

    assert summarise(places) == {"residents_longer_drive": 40, "extra_minutes_mean": 4,
                                 "residents_no_road_access": 500}


def test_an_exact_half_rounds_up_not_to_even():
    # (10 x 2 + 10 x 3) / 20 = 2.5: half up gives 3, Python's round() would give 2.
    places = [place("a", 10, 10, 12, "longer"), place("b", 10, 10, 13, "longer")]

    assert summarise(places)["extra_minutes_mean"] == 3


def test_if_rebuilt_counts_only_places_that_save_a_minute_and_keeps_restored_apart():
    places = [place("a", 10, 10, 14, "longer"),    # saves 4
              place("b", 30, 10, 13, "longer"),    # saves 1
              place("c", 200, 10, 12, "longer"),   # saves 0: not counted
              place("d", 60, 10, None, "none"),    # restored: counted apart
              place("e", 90, 10, None, "none")]    # still cut off
    reopened = {"a": 10, "b": 12, "c": 12, "d": 25, "e": None}

    effect, helped = rebuilt_effect(places, reopened)

    # (10 x 4 + 30 x 1) / 40 = 1.75, so 2.
    assert effect == {"residents_shorter_drive": 40, "minutes_saved_mean": 2,
                      "residents_access_restored": 60}
    assert helped == ["a", "b", "d"]
    assert score(effect) == 40 * 2 + 60 * 60


def test_a_village_behind_one_break_is_restored_by_that_section(valley):
    result = run(valley, {"s-a": SECTIONS["s-a"]})
    [section] = result["sections"]

    assert section["if_rebuilt"]["residents_access_restored"] == 100
    assert section["score"] == 100 * 60


def test_a_short_crossing_edge_stays_open_and_a_stub_past_the_end_too():
    from pipeline.scenario import to_metric

    # Section along a road from x=0.0000 to x=0.0010 (about 71 m); a 10 m road crosses its
    # middle; a 10 m stub continues straight past its east end.
    lat = 50.40
    graph = build_graph([
        road("secondary", (16.7000, lat), (16.7010, lat), osm_id=1),
        road("secondary", (16.7005, lat - 0.000045), (16.7005, lat + 0.000045), osm_id=2),
        road("secondary", (16.7010, lat), (16.70114, lat), osm_id=3),
    ])
    section = to_metric(shapely.LineString([(16.7000, lat), (16.7010, lat)]))

    matched = EdgeIndex(graph).match(section)

    assert matched == {frozenset(((16.7000, lat), (16.7010, lat)))}


def test_a_short_break_on_a_long_edge_closes_the_edge():
    from pipeline.scenario import to_metric

    graph = build_graph([road("secondary", (16.70, 50.40), (16.7028, 50.40), osm_id=1)])
    section = to_metric(shapely.LineString([(16.7013, 50.40), (16.7016, 50.40)]))  # ~21 m

    assert EdgeIndex(graph).match(section) == {frozenset(((16.70, 50.40), (16.7028, 50.40)))}


def test_an_access_leg_that_crosses_a_closed_section_is_not_used():
    from pipeline.scenario import leg_crossings, minutes_at, to_metric

    # The village V lies between road S (fast, 44 m south) and road N (a slow detour, 67 m
    # north). A destroyed section runs between V and road S, so with it closed V must use N.
    s_mid, n_mid = (16.705, 50.4000), (16.705, 50.4010)
    target = (16.730, 50.4000)
    graph = build_graph([
        road("secondary", (16.700, 50.4000), s_mid, target, osm_id=1),
        road("residential", (16.700, 50.4010), n_mid, (16.705, 50.4300), target, osm_id=2),
    ])
    village = {"id": "p-1", "name": "V", "residents": 10, "lon": 16.705, "lat": 50.4004}
    target_node, _, anchors = anchor(graph, [village], {"lon": target[0], "lat": target[1]})
    break_line = to_metric(shapely.LineString([(16.703, 50.4002), (16.707, 50.4002)]))

    crossings = leg_crossings(graph, [village], anchors, {"s-x": break_line})
    open_now = minutes_at(graph, target_node, anchors, frozenset(), frozenset(), crossings)
    closed = minutes_at(graph, target_node, anchors, frozenset(), frozenset({"s-x"}), crossings)

    by_node = dict(zip([node for node, _ in anchors["p-1"]], crossings["p-1"]))
    assert by_node[s_mid] == {"s-x"} and by_node[n_mid] == frozenset()
    assert closed["p-1"] > open_now["p-1"]


def test_every_geometry_is_a_line_with_at_least_two_distinct_points(scenario):
    # Sections are LineString or, where a run of Destroyed segments branches, MultiLineString.
    for key in ("sections", "warnings", "unobserved"):
        for item in scenario[key]:
            geometry = item["geometry"]
            assert geometry["type"] in {"LineString", "MultiLineString"}, (key, item["id"])
            parts = ([geometry["coordinates"]] if geometry["type"] == "LineString"
                     else geometry["coordinates"])
            assert parts, (key, item["id"])
            for part in parts:
                assert len({tuple(point) for point in part}) >= 2, (key, item["id"])
    for key in ("places", "sections", "unobserved"):
        assert all(isinstance(item["name"], str) and item["name"] for item in scenario[key])
