"""Repair plans: the best set of k sections to reopen together (SPEC "Data contract")."""

import json

import pytest

from pipeline.common import SCENARIO
from pipeline.graph import anchor, build_graph
from pipeline.scenario import compute, minutes_at, rebuilt_effect, repair_plans, score

# A hand-made valley (lon, lat), as in test_t07_scenario. T is the hospital. V1 sits behind
# two breaks in a row (s-a, s-b) on its only road; V2 has a slow detour around the break s-c.
# The break s-e is on a spur past the hospital that nobody drives.
#
#   V1 --s-a-- J1 --s-b-- J2 ---------- T --s-e-- E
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
E = (16.71, 50.40)


def road(road_class, *points, osm_id):
    return {"type": "Feature", "properties": {"road_class": road_class, "osm_id": osm_id},
            "geometry": {"type": "LineString", "coordinates": [list(p) for p in points]}}


def valley_roads():
    return [
        road("secondary", V1, J1, osm_id=1),
        road("secondary", J1, J2, osm_id=2),
        road("secondary", J2, T, osm_id=3),
        road("secondary", V2, J3, osm_id=4),
        road("secondary", J3, T, osm_id=5),
        road("residential", V2, D, T, osm_id=6),
        road("secondary", T, E, osm_id=7),
    ]


VALLEY_PLACES = [
    {"id": "p-1", "name": "V1", "residents": 100, "lon": V1[0], "lat": V1[1]},
    {"id": "p-2", "name": "V2", "residents": 50, "lon": V2[0], "lat": V2[1]},
    {"id": "p-3", "name": "J2", "residents": 30, "lon": J2[0], "lat": J2[1]},
]

VALLEY_SECTIONS = {
    "s-a": {frozenset((V1, J1))},
    "s-b": {frozenset((J1, J2))},
    "s-c": {frozenset((V2, J3))},
    "s-d": set(),  # a section on no routable road
    "s-e": {frozenset((T, E))},
}
VALLEY_LENGTHS = {"s-a": 30, "s-b": 40, "s-c": 20, "s-d": 1, "s-e": 5}


def setting(features, places, section_edges, crossings=None):
    graph = build_graph(features)
    target_node, _, anchors = anchor(graph, places, {"lon": T[0], "lat": T[1]})
    before = minutes_at(graph, target_node, anchors, frozenset())
    rows = [dict(p, minutes_before=before[p["id"]]) for p in places]
    result = compute(graph, target_node, anchors, rows, section_edges, crossings)
    return graph, target_node, anchors, result


def plans_for(features, places, section_edges, lengths):
    graph, target_node, anchors, result = setting(features, places, section_edges)
    return repair_plans(graph, target_node, anchors, result["places"], section_edges, lengths)


@pytest.fixture(scope="module")
def valley():
    graph, target_node, anchors, result = setting(valley_roads(), VALLEY_PLACES, VALLEY_SECTIONS)
    plans = repair_plans(graph, target_node, anchors, result["places"], VALLEY_SECTIONS,
                         VALLEY_LENGTHS)
    return graph, target_node, anchors, result, plans


def test_a_chain_of_two_breaks_is_one_plan_that_beats_both_sections_alone(valley):
    _, _, _, result, plans = valley
    alone = {s["id"]: s["score"] for s in result["sections"]}
    two = plans["plans"][1]

    assert two["repairs"] == 2 and two["section_ids"] == ["s-a", "s-b"]
    assert two["effect"] == {"residents_shorter_drive": 0, "minutes_saved_mean": 0,
                             "residents_access_restored": 100}
    assert two["place_ids"] == ["p-1"] and two["length_m"] == 30 + 40
    assert score(two["effect"]) > alone["s-a"] + alone["s-b"]


def test_plan_two_need_not_contain_plan_one(valley):
    _, _, _, result, plans = valley
    best_alone = min(result["sections"], key=lambda s: s["rank"])["id"]
    one, two = plans["plans"][0], plans["plans"][1]

    assert one["section_ids"] == [best_alone] == ["s-c"]
    assert "s-c" not in two["section_ids"]


def test_every_plan_effect_equals_a_fresh_recomputation(valley):
    graph, target_node, anchors, result, plans = valley

    assert len(plans["plans"]) == 3
    for plan in plans["plans"]:
        closed = set()
        for sid, edges in VALLEY_SECTIONS.items():
            if sid not in plan["section_ids"]:
                closed |= edges
        minutes = minutes_at(graph, target_node, anchors, frozenset(closed))
        assert (plan["effect"], plan["place_ids"]) == rebuilt_effect(result["places"], minutes)


def test_plans_stop_at_the_first_that_equals_reopening_every_section(valley):
    _, _, _, result, plans = valley
    v2 = {p["id"]: p for p in result["places"]}["p-2"]
    everything = {"residents_shorter_drive": 50,
                  "minutes_saved_mean": v2["minutes_after"] - v2["minutes_before"],
                  "residents_access_restored": 100}

    assert plans["all_sections"] == {"repairs": 5, "length_m": 30 + 40 + 20 + 1 + 5,
                                     "effect": everything}
    assert [p["repairs"] for p in plans["plans"]] == [1, 2, 3]
    assert plans["plans"][-1]["effect"] == everything
    assert plans["plans"][-1]["section_ids"] == ["s-a", "s-b", "s-c"]


def test_a_section_that_closes_no_road_is_never_in_a_plan():
    # Without s-c every single section gives 0, so the tie on length decides plan 1: the 5 m
    # spur s-e wins, and the 1 m section on no road would win if it were searched.
    sections = {k: v for k, v in VALLEY_SECTIONS.items() if k != "s-c"}

    plans = plans_for(valley_roads(), VALLEY_PLACES, sections, VALLEY_LENGTHS)

    assert [p["section_ids"] for p in plans["plans"]] == [["s-e"], ["s-a", "s-b"]]
    assert plans["all_sections"]["repairs"] == 4


# A star: villages around the hospital, each behind its own break on its only road.
def star(count):
    villages = [(round(T[0] + 0.01 * dx, 4), round(T[1] + 0.01 * dy, 4))
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1)][:count]]
    features = [road("secondary", v, T, osm_id=i) for i, v in enumerate(villages, start=1)]
    return villages, features


def test_a_tie_goes_to_the_shorter_plan_then_to_the_lower_ids():
    villages, features = star(2)
    places = [{"id": f"p-{i}", "name": f"V{i}", "residents": 100, "lon": v[0], "lat": v[1]}
              for i, v in enumerate(villages, start=1)]
    # s-y comes first in the input, so the lower id has to win by the rule, not by order.
    sections = {"s-y": {frozenset((villages[1], T))}, "s-x": {frozenset((villages[0], T))}}

    shorter_y = plans_for(features, places, sections, {"s-x": 50, "s-y": 40})
    same_length = plans_for(features, places, sections, {"s-x": 50, "s-y": 50})

    assert shorter_y["plans"][0]["section_ids"] == ["s-y"]
    assert same_length["plans"][0]["section_ids"] == ["s-x"]
    assert score(shorter_y["plans"][0]["effect"]) == 100 * 60


def test_a_plan_keeps_an_access_leg_closed_while_the_section_it_crosses_is_closed():
    # V2's only access leg crosses s-x (a hand-made crossings table), so reopening s-y alone
    # gives V2 nothing; with the legs ignored, s-y (200 residents) would win plan 1.
    villages, features = star(2)
    places = [{"id": "p-1", "name": "V1", "residents": 100, "lon": villages[0][0],
               "lat": villages[0][1]},
              {"id": "p-2", "name": "V2", "residents": 200, "lon": villages[1][0],
               "lat": villages[1][1]}]
    sections = {"s-x": {frozenset((villages[0], T))}, "s-y": {frozenset((villages[1], T))}}
    graph, target_node, anchors, _ = setting(features, places, {})
    crossings = {"p-1": [frozenset()] * len(anchors["p-1"]),
                 "p-2": [frozenset({"s-x"})] * len(anchors["p-2"])}
    graph, target_node, anchors, result = setting(features, places, sections, crossings)

    plans = repair_plans(graph, target_node, anchors, result["places"], sections,
                         {"s-x": 10, "s-y": 10}, crossings)

    assert [p["section_ids"] for p in plans["plans"]] == [["s-x"], ["s-x", "s-y"]]
    assert plans["plans"][0]["effect"]["residents_access_restored"] == 100
    assert plans["plans"][1]["effect"]["residents_access_restored"] == 300


def test_at_most_five_plans_are_listed():
    villages, features = star(6)
    places = [{"id": f"p-{i}", "name": f"V{i}", "residents": 10 * i, "lon": v[0], "lat": v[1]}
              for i, v in enumerate(villages, start=1)]
    sections = {f"s-{i}": {frozenset((v, T))} for i, v in enumerate(villages, start=1)}
    lengths = dict.fromkeys(sections, 10)

    plans = plans_for(features, places, sections, lengths)

    assert [p["repairs"] for p in plans["plans"]] == [1, 2, 3, 4, 5]
    assert plans["plans"][4]["section_ids"] == ["s-2", "s-3", "s-4", "s-5", "s-6"]
    assert plans["plans"][4]["effect"] != plans["all_sections"]["effect"]


def test_the_plans_do_not_depend_on_the_order_of_the_sections():
    forward = plans_for(valley_roads(), VALLEY_PLACES, VALLEY_SECTIONS, VALLEY_LENGTHS)
    backward = plans_for(valley_roads(), VALLEY_PLACES, dict(reversed(VALLEY_SECTIONS.items())),
                         VALLEY_LENGTHS)

    assert forward["plans"] and json.dumps(forward) == json.dumps(backward)


@pytest.fixture(scope="module")
def scenario():
    assert SCENARIO.exists(), "run: python -m pipeline.scenario"
    return json.loads(SCENARIO.read_text(encoding="utf-8"))


def test_the_scenario_file_lists_the_plans_by_the_rules(scenario):
    plans = scenario["repair_plans"]
    sections = {s["id"]: s for s in scenario["sections"]}
    place_ids = {p["id"] for p in scenario["places"]}

    assert set(plans) == {"all_sections", "plans"}
    assert plans["all_sections"]["repairs"] == len(sections)
    assert plans["all_sections"]["length_m"] == sum(s["length_m"] for s in sections.values())
    assert [p["repairs"] for p in plans["plans"]] == list(range(1, len(plans["plans"]) + 1))
    assert 1 <= len(plans["plans"]) <= 5
    effects = [p["effect"] for p in plans["plans"]]
    if len(plans["plans"]) < 5:
        assert effects[-1] == plans["all_sections"]["effect"]
    assert plans["all_sections"]["effect"] not in effects[:-1]
    for plan in plans["plans"]:
        assert list(plan) == ["repairs", "section_ids", "length_m", "place_ids", "effect"]
        assert plan["section_ids"] == sorted(set(plan["section_ids"]))
        assert len(plan["section_ids"]) == plan["repairs"]
        assert plan["length_m"] == sum(sections[sid]["length_m"] for sid in plan["section_ids"])
        assert set(plan["place_ids"]) <= place_ids
