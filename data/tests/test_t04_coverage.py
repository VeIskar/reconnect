"""T-04 follow-up: how much of the roads behind the results Copernicus assessed."""

import json

import pytest
import shapely
from shapely.geometry import shape

from pipeline.common import INTERIM, SCENARIO
from pipeline.graph import load_graph
from pipeline.scenario import to_metric


@pytest.fixture(scope="module")
def coverage():
    path = INTERIM / "coverage.geojson"
    assert path.exists(), "run: python -m pipeline.coverage"
    return json.loads(path.read_text(encoding="utf-8"))


def by_kind(document, kind):
    return [f for f in document["features"] if f["properties"]["kind"] == kind]


def test_a_road_splits_into_assessed_not_analysed_and_outside():
    from pipeline.coverage import split_by_cause

    road = shapely.LineString([(0, 0), (100, 0)])
    area = shapely.box(-10, -10, 60, 10)  # the area of interest covers 0 to 60 m
    not_analysed = shapely.box(40, -10, 50, 10)  # 10 m of it were not analysed

    assert split_by_cause(road, area, not_analysed) == {
        "assessed_m": 50, "not_analysed_m": 10, "outside_m": 40}


def test_the_stored_coverage_is_what_the_code_computes_now(coverage):
    from pipeline.coverage import along_warnings, split_by_cause, used_routes, warning_lines

    area = shapely.union_all([to_metric(shape(f["geometry"]))
                              for f in by_kind(coverage, "assessed_area")])
    not_analysed = shapely.union_all([to_metric(shape(f["geometry"]))
                                      for f in by_kind(coverage, "not_analysed")])
    routes = used_routes(load_graph())

    split = split_by_cause(shapely.union_all(list(routes.values())), area, not_analysed)
    summary = coverage["summary"]
    assert {k: summary[k] for k in split} == split
    assert summary["route_m"] == sum(split.values())
    assert summary["places_with_a_route"] == len(routes)
    places = json.loads((INTERIM / "places.json").read_text(encoding="utf-8"))
    residents = {p["id"]: p["residents"] for p in places}
    warned, metres = along_warnings(routes, warning_lines())
    assert summary["residents_whose_route_runs_along_a_warning"] == sum(residents[p] for p in warned)
    assert summary["warning_m_along_the_routes"] == metres


def test_a_warning_counts_for_a_route_only_when_it_runs_along_it():
    from pipeline.coverage import along_warnings

    route = shapely.LineString([(0, 0), (1000, 0)])
    along = shapely.LineString([(100, 3), (200, 3)])  # on the road, 3 m off its axis
    across = shapely.LineString([(500, -50), (500, 50)])  # a side road crossing it
    assert along_warnings({"p": route}, [across])[0] == set()
    places, metres = along_warnings({"p": route}, [along, across])
    assert places == {"p"}
    assert metres == 100 + 16


def test_the_unassessed_pieces_add_up_and_can_be_drawn(coverage):
    pieces = by_kind(coverage, "unassessed_route")
    summary = coverage["summary"]
    for cause, key in (("outside the assessed areas", "outside_m"),
                       ("not analysed", "not_analysed_m")):
        total = sum(f["properties"]["length_m"] for f in pieces
                    if f["properties"]["cause"] == cause)
        assert abs(total - summary[key]) <= max(5, 0.005 * summary[key]), cause
    for f in pieces:
        assert f["geometry"]["type"] == "LineString"
        assert len({tuple(p) for p in f["geometry"]["coordinates"]}) >= 2


def test_the_road_labelled_no_observation_is_one_of_the_unassessed_pieces(coverage):
    unassessed = shapely.union_all([to_metric(shape(f["geometry"]))
                                    for f in by_kind(coverage, "unassessed_route")])
    scenario = json.loads(SCENARIO.read_text(encoding="utf-8"))
    for road in scenario["unobserved"]:
        line = to_metric(shape(road["geometry"]))
        assert line.intersection(unassessed.buffer(2)).length >= 0.95 * line.length, road["id"]
