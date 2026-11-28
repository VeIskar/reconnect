"""T-06, edge of the model: Czech roads in the graph carry no route through Czechia."""

import json

import pytest

from pipeline.common import INTERIM, SCENARIO
from pipeline.graph import build_graph, load_graph

# Polish road P1-P2-P3; Czech road C1-C2; a Czech stub C3-C4.
P1, P2, P3 = (16.80, 50.30), (16.82, 50.30), (16.84, 50.30)
C1, C2, C3, C4 = (16.80, 50.28), (16.84, 50.28), (16.82, 50.29), (16.82, 50.28)


def road(*points):
    return {"type": "Feature", "properties": {"road_class": "tertiary", "osm_id": 1},
            "geometry": {"type": "LineString", "coordinates": [list(p) for p in points]}}


@pytest.fixture(scope="module")
def border():
    path = INTERIM / "border.json"
    assert path.exists(), "run: python -m pipeline.border"
    return json.loads(path.read_text(encoding="utf-8"))


def test_a_czech_fragment_with_two_gates_is_a_way_through_and_a_stub_is_not():
    from pipeline.border import fragments

    graph = build_graph([road(P1, P2, P3), road(P1, C1, C2, P3), road(P2, C3, C4)])
    pieces = fragments(graph, czech={C1, C2, C3, C4})

    assert sorted(len(piece["gates"]) for piece in pieces) == [1, 2]


def test_the_stored_czech_fragments_are_what_the_code_finds_now(border):
    from pipeline.border import fragments

    graph = load_graph()
    czech = {tuple(node) for node in border["czech_nodes"]}
    assert czech and czech <= set(graph.nodes)

    pieces = fragments(graph, czech)
    assert [piece["gates"] for piece in pieces] == [piece["gates"] for piece in border["fragments"]]


def test_without_any_czech_road_no_drive_minute_changes(border):
    from pipeline.border import minutes_before_and_after, without

    czech = {tuple(node) for node in border["czech_nodes"]}
    before, after = minutes_before_and_after(without(load_graph(), czech))

    places = json.loads(SCENARIO.read_text(encoding="utf-8"))["places"]
    assert before == {p["id"]: p["minutes_before"] for p in places}
    assert after == {p["id"]: p["minutes_after"] for p in places}


def test_even_a_fast_link_between_all_czech_gates_changes_no_drive_minute(border):
    from pipeline.border import linked, minutes_before_and_after

    gates = [tuple(gate) for piece in border["fragments"] for gate in piece["gates"]]
    assert len(gates) >= 2
    before, after = minutes_before_and_after(linked(load_graph(), gates))

    places = json.loads(SCENARIO.read_text(encoding="utf-8"))["places"]
    assert before == {p["id"]: p["minutes_before"] for p in places}
    assert after == {p["id"]: p["minutes_after"] for p in places}
