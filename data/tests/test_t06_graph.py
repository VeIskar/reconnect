"""T-06: the road graph and the drive minutes to the hospital before the flood."""

import json

import pytest

from pipeline.common import BASEMAP, FIXTURES, INTERIM
from pipeline.graph import (
    ACCESS_SPEED_KMH,
    SPEEDS_KMH,
    baseline,
    build_graph,
    drive_minutes,
    load_graph,
    whole_minutes,
)

# A tiny valley near Klodzko, in lon, lat. 0.01 degree of longitude here is about 711 m.
#
#   A ---- secondary ---- B ---- secondary ---- T (target)
#    \                                         /
#     ------------- residential --------------
#
# The bridge X-Y crosses the road A-B without a shared vertex.
A, B, T = (16.70, 50.40), (16.72, 50.40), (16.74, 50.40)
X, Y = (16.71, 50.395), (16.71, 50.405)


def road(road_class, *points, osm_id=1):
    return {
        "type": "Feature",
        "properties": {"road_class": road_class, "osm_id": osm_id},
        "geometry": {"type": "LineString", "coordinates": [list(p) for p in points]},
    }


@pytest.fixture
def valley():
    return build_graph([
        road("secondary", A, B, osm_id=1),
        road("secondary", B, T, osm_id=2),
        road("residential", A, (16.72, 50.39), T, osm_id=3),
        road("tertiary", X, Y, osm_id=4),
    ])


def test_edge_length_is_measured_in_metres(valley):
    # 0.02 degree of longitude at 50.4 N is about 1,419 m; EPSG:2180 is within 1% of it.
    assert valley[A][B]["length_m"] == pytest.approx(1419, rel=0.01)


def test_drive_time_follows_the_speed_of_the_road_class(valley):
    minutes = valley[A][B]["length_m"] / 1000 / SPEEDS_KMH["secondary"] * 60

    assert valley[A][B]["minutes"] == pytest.approx(minutes)


def test_the_fastest_route_is_taken(valley):
    minutes = drive_minutes(valley, T)

    assert minutes[A] == pytest.approx(valley[A][B]["minutes"] + valley[B][T]["minutes"])


def test_a_closed_edge_forces_the_detour(valley):
    minutes = drive_minutes(valley, T, closed={frozenset((A, B))})

    detour = valley[A][(16.72, 50.39)]["minutes"] + valley[(16.72, 50.39)][T]["minutes"]
    assert minutes[A] == pytest.approx(detour)


def test_a_bridge_does_not_connect_to_the_road_below(valley):
    minutes = drive_minutes(valley, T)

    assert X not in minutes and Y not in minutes


def test_baseline_rounds_half_up_and_reports_every_place(valley):
    places = [{"id": "p-1", "name": "A", "lon": A[0], "lat": A[1]},
              {"id": "p-2", "name": "B", "lon": B[0], "lat": B[1] + 0.001}]
    target = {"lon": T[0], "lat": T[1]}

    result = baseline(valley, places, target)

    by_id = {row["id"]: row for row in result["places"]}
    # A to T on the two secondary edges: about 2 x 1,419 m at 50 km/h = 3.41 min, so 3.
    assert by_id["p-1"]["minutes_exact"] == pytest.approx(3.41, abs=0.02)
    assert by_id["p-1"]["minutes_before"] == 3
    # p-2 is 111 m north of B: its access leg is driven at ACCESS_SPEED_KMH.
    assert by_id["p-2"]["snap_m"] == pytest.approx(111, abs=2)
    leg = 0.111 / ACCESS_SPEED_KMH * 60
    assert by_id["p-2"]["minutes_exact"] == pytest.approx(
        drive_minutes(valley, T)[B] + leg, abs=0.02)
    assert [whole_minutes(m) for m in (12.49, 12.5, 13.0)] == [12, 13, 13]


def test_a_place_on_a_closed_road_still_reaches_the_roads_beside_it():
    # The village point lies on a 142 m destroyed stretch west-middle-east of A-B. Both edges
    # of that stretch close; the nodes 71 m west and east of it stay reachable.
    west, middle, east = (16.709, 50.40), (16.71, 50.40), (16.711, 50.40)
    graph = build_graph([road("secondary", A, west, middle, east, B, osm_id=1),
                         road("secondary", B, T, osm_id=2),
                         road("residential", A, (16.72, 50.39), T, osm_id=3)])
    place = {"id": "p-1", "name": "Mid", "lon": middle[0], "lat": middle[1] + 0.0002}
    from pipeline.graph import anchor, place_minutes

    _, _, anchors = anchor(graph, [place], {"lon": T[0], "lat": T[1]})
    closed = {frozenset((west, middle)), frozenset((middle, east))}
    reached = drive_minutes(graph, T, closed=closed)

    assert middle not in reached
    assert place_minutes(reached, anchors["p-1"]) is not None
    # With only the nearest node as access point the place would be cut off.
    assert place_minutes(reached, anchors["p-1"][:1]) is None


@pytest.fixture(scope="module")
def real_baseline():
    path = INTERIM / "baseline.json"
    assert path.exists(), "run: python -m pipeline.graph"
    return {row["id"]: row for row in json.loads(path.read_text(encoding="utf-8"))["places"]}


def test_the_stored_baseline_is_what_the_code_computes_now(real_baseline):
    places = json.loads((INTERIM / "places.json").read_text(encoding="utf-8"))
    target = json.loads((INTERIM / "target.json").read_text(encoding="utf-8"))

    fresh = baseline(load_graph(), places, target)

    assert {row["id"]: row for row in fresh["places"]} == real_baseline


def test_no_bridge_shares_an_inner_vertex_with_another_road():
    features = json.loads(BASEMAP.read_text(encoding="utf-8"))["features"]
    owners = {}
    for i, f in enumerate(features):
        for vertex in f["geometry"]["coordinates"]:
            owners.setdefault(tuple(vertex), set()).add(i)

    for i, f in enumerate(features):
        if f["properties"].get("bridge"):
            for vertex in f["geometry"]["coordinates"][1:-1]:
                assert owners[tuple(vertex)] == {i}, f["properties"]["osm_id"]


def test_every_place_has_a_drive_time_before_the_flood(real_baseline):
    places = json.loads((INTERIM / "places.json").read_text(encoding="utf-8"))

    assert set(real_baseline) == {p["id"] for p in places}
    assert all(row["minutes_before"] > 0 for row in real_baseline.values())


def test_three_places_are_within_20_percent_of_an_independent_route_planner(real_baseline):
    reference = json.loads((FIXTURES / "reference_drive_times.json").read_text(encoding="utf-8"))
    held_out = reference["held_out"]["places"]
    calibration = {p["id"] for p in reference["calibration"]["places"]}

    # The speed table was chosen on the calibration places; the test uses the other three.
    assert len(held_out) == 3 and not calibration & {p["id"] for p in held_out}
    for place in held_out:
        ours = real_baseline[place["id"]]["minutes_before"]
        assert abs(ours - place["minutes"]) <= 0.20 * place["minutes"], (place["name"], ours)
