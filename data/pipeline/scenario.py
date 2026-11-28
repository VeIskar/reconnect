"""T-07: drive minutes after the flood, the ranking of sections and data/processed/scenario.json.

Run from data/: python -m pipeline.scenario
Inputs: the road graph (T-06), interim/places.json, interim/target.json, interim/baseline.json,
interim/damage.geojson and interim/sources.json. Output: data/processed/scenario.json in the
shape of SPEC "Field contract", computed by the rules of SPEC "Data contract".

A graph edge belongs to a Destroyed section when the two run in about the same direction and
either at least half of the edge lies within MATCH_BUFFER_M of the section or at least half of
the section lies within MATCH_BUFFER_M of the edge (a short break on a long edge). The buffers
have flat ends, so a road that only crosses a section or continues past its end stays open.

A place reaches the network through its access points (pipeline.graph). The straight leg from
the place to an access point is driven too, so a leg that crosses a closed section is closed.
"""

import itertools
import math

import numpy as np
import shapely
import shapely.ops
from pyproj import Transformer

from pipeline.common import INTERIM, METRIC, SCENARIO, WGS84, read_json, write_json
from pipeline.graph import anchor, drive_minutes, load_graph, place_minutes, whole_minutes

MATCH_BUFFER_M = 8.0
MATCH_SHARE = 0.5
MATCH_MAX_ANGLE = 30.0
MINUTES_PER_RESTORED_RESIDENT = 60
MAX_PLAN_REPAIRS = 5

TO_METRIC = Transformer.from_crs(WGS84, METRIC, always_xy=True)


def mean_half_up(weighted_sum: int, weight: int) -> int:
    """A mean of whole numbers rounded half up in integers (12.5 gives 13); 0 with no weight."""
    if weight == 0:
        return 0
    return (2 * weighted_sum + weight) // (2 * weight)


def to_metric(geometry):
    return shapely.transform(geometry, lambda xy: np.column_stack(
        TO_METRIC.transform(xy[:, 0], xy[:, 1])))


def bearing(a, b) -> float:
    """Direction of a segment in degrees, 0 to 180 (a road has no direction here)."""
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 180


def angle_between(x: float, y: float) -> float:
    diff = abs(x - y) % 180
    return min(diff, 180 - diff)


class EdgeIndex:
    """Graph edges as metric segments, for matching them to sections."""

    def __init__(self, graph):
        self.keys = []
        segments = []
        for u, v in graph.edges:
            self.keys.append(frozenset((u, v)))
            segments.append(shapely.LineString([graph.nodes[u]["xy"], graph.nodes[v]["xy"]]))
        self.segments = segments
        self.tree = shapely.STRtree(segments)

    def match(self, section_metric) -> set:
        """Edges that run along the section (see the module docstring)."""
        zone = section_metric.buffer(MATCH_BUFFER_M, cap_style="flat")
        parts = list(getattr(section_metric, "geoms", [section_metric]))
        matched = set()
        for i in self.tree.query(zone, predicate="intersects"):
            segment = self.segments[i]
            if segment.length == 0:
                continue
            near = min(parts, key=lambda p: p.distance(segment.centroid))
            edge_share = segment.intersection(zone).length / segment.length
            lane = segment.buffer(MATCH_BUFFER_M, cap_style="flat")
            section_share = near.intersection(lane).length / near.length if near.length else 0
            if edge_share < MATCH_SHARE and section_share < MATCH_SHARE:
                continue
            a, b = segment.coords[0], segment.coords[-1]
            position = near.project(segment.centroid)
            p0 = near.interpolate(max(position - 2.0, 0))
            p1 = near.interpolate(min(position + 2.0, near.length))
            if (p0.x, p0.y) == (p1.x, p1.y):
                continue
            if angle_between(bearing(a, b), bearing((p0.x, p0.y), (p1.x, p1.y))) > MATCH_MAX_ANGLE:
                continue
            matched.add(self.keys[i])
        return matched


def leg_crossings(graph, places, anchors, sections_metric: dict) -> dict:
    """For every access point of every place, the sections its straight leg crosses.

    The leg is trimmed by 1 m at both ends, so a node at the end of a section does not count.
    """
    tree_ids = list(sections_metric)
    tree = shapely.STRtree([sections_metric[sid] for sid in tree_ids])
    crossings = {}
    for place in places:
        x, y = TO_METRIC.transform(place["lon"], place["lat"])
        rows = []
        for node, metres in anchors[place["id"]]:
            if metres <= 2:
                rows.append(frozenset())
                continue
            leg = shapely.ops.substring(shapely.LineString([(x, y), graph.nodes[node]["xy"]]),
                                        1, metres - 1)
            rows.append(frozenset(tree_ids[i] for i in tree.query(leg, predicate="intersects")))
        crossings[place["id"]] = rows
    return crossings


def minutes_at(graph, target_node, anchors, closed, closed_sections=frozenset(),
               crossings=None) -> dict:
    """Whole drive minutes from every place to the target, None when there is no route.

    `closed` holds the closed edges; an access point whose leg crosses a section in
    `closed_sections` (per `crossings`) is not used.
    """
    reached = drive_minutes(graph, target_node, closed=closed)
    result = {}
    for pid, points in anchors.items():
        if crossings is not None:
            points = [pt for pt, crossed in zip(points, crossings[pid])
                      if not crossed & closed_sections]
        minutes = place_minutes(reached, points) if points else None
        result[pid] = None if minutes is None else whole_minutes(minutes)
    return result


def access(before: int, after: int | None) -> str:
    if after is None:
        return "none"
    return "longer" if after > before else "unchanged"


def summarise(places) -> dict:
    longer = [p for p in places if p["access"] == "longer"]
    residents = sum(p["residents"] for p in longer)
    extra = sum(p["residents"] * (p["minutes_after"] - p["minutes_before"]) for p in longer)
    return {
        "residents_longer_drive": residents,
        "extra_minutes_mean": mean_half_up(extra, residents),
        "residents_no_road_access": sum(p["residents"] for p in places if p["access"] == "none"),
    }


def rebuilt_effect(places, reopened_minutes) -> tuple[dict, list]:
    """What reopening one section gives, by SPEC "Data contract"; and the places it helps."""
    shorter = []
    restored = []
    for p in places:
        now = reopened_minutes[p["id"]]
        if p["access"] == "longer" and now is not None and p["minutes_after"] - now >= 1:
            shorter.append((p, p["minutes_after"] - now))
        elif p["access"] == "none" and now is not None:
            restored.append(p)
    residents = sum(p["residents"] for p, _ in shorter)
    saved = sum(p["residents"] * minutes for p, minutes in shorter)
    effect = {
        "residents_shorter_drive": residents,
        "minutes_saved_mean": mean_half_up(saved, residents),
        "residents_access_restored": sum(p["residents"] for p in restored),
    }
    helped = sorted([p["id"] for p, _ in shorter] + [p["id"] for p in restored])
    return effect, helped


def score(effect: dict) -> int:
    return (effect["residents_shorter_drive"] * effect["minutes_saved_mean"]
            + effect["residents_access_restored"] * MINUTES_PER_RESTORED_RESIDENT)


def closed_edges(section_edges: dict, reopened=frozenset()) -> frozenset:
    """Edges closed by the sections not in `reopened`; an edge that two sections close stays
    closed until both are reopened."""
    return frozenset().union(*(e for sid, e in section_edges.items() if sid not in reopened))


def reopen_effect(graph, target_node, anchors, places, section_edges: dict, reopened,
                  crossings=None) -> tuple[dict, list]:
    """The effect of reopening the sections in `reopened` together, every other one closed.

    `places` are the places after the flood (compute()["places"]).
    """
    reopened = frozenset(reopened)
    minutes = minutes_at(graph, target_node, anchors, closed_edges(section_edges, reopened),
                         frozenset(section_edges) - reopened, crossings)
    return rebuilt_effect(places, minutes)


def compute(graph, target_node, anchors, places, section_edges: dict, crossings=None) -> dict:
    """Places after the flood, the summary and every section's effect and rank.

    `places` carry id, residents and minutes_before; `section_edges` maps a section id to the
    set of graph edges it closes; `crossings` is the output of leg_crossings, or None.
    """
    after = minutes_at(graph, target_node, anchors, closed_edges(section_edges),
                       frozenset(section_edges), crossings)
    out_places = []
    for p in places:
        row = dict(p)
        row["minutes_after"] = after[p["id"]]
        row["access"] = access(p["minutes_before"], after[p["id"]])
        out_places.append(row)

    sections = []
    for sid, edges in section_edges.items():
        # Every other section stays closed, also where two sections close the same edge.
        effect, helped = reopen_effect(graph, target_node, anchors, out_places, section_edges,
                                       {sid}, crossings)
        sections.append({"id": sid, "if_rebuilt": effect, "place_ids": helped,
                         "score": score(effect), "edges": len(edges)})
    # Largest score first; ties broken by restored access, then by id, so the order is stable.
    sections.sort(key=lambda s: (-s["score"], -s["if_rebuilt"]["residents_access_restored"],
                                 s["id"]))
    for rank, section in enumerate(sections, start=1):
        section["rank"] = rank
    return {"places": out_places, "summary": summarise(out_places), "sections": sections}


def repair_plans(graph, target_node, anchors, places, section_edges: dict, lengths: dict,
                 crossings=None) -> dict:
    """SPEC "Data contract", repair plans: the best set of k sections for k = 1, 2, ...

    `places` are the places after the flood (compute()["places"]); `lengths` maps a section id
    to its length_m. Plan k is searched over every combination of k sections that close at
    least one graph edge: the largest score wins, a tie goes to the shorter total length, then
    to the lower ids. The list stops at the first plan whose effect equals reopening every
    section, or after MAX_PLAN_REPAIRS plans. Plans are independent answers, not an order of
    work: plan 2 need not contain plan 1.
    """
    def length(ids):
        return sum(lengths[sid] for sid in ids)

    everything, _ = reopen_effect(graph, target_node, anchors, places, section_edges,
                                  section_edges, crossings)
    candidates = sorted(sid for sid, edges in section_edges.items() if edges)
    plans = []
    for k in range(1, min(MAX_PLAN_REPAIRS, len(candidates)) + 1):
        best = None
        for ids in itertools.combinations(candidates, k):
            effect, helped = reopen_effect(graph, target_node, anchors, places, section_edges,
                                           ids, crossings)
            key = (-score(effect), length(ids), ids)
            if best is None or key < best[0]:
                best = (key, ids, effect, helped)
        _, ids, effect, helped = best
        plans.append({"repairs": k, "section_ids": list(ids), "length_m": length(ids),
                      "place_ids": helped, "effect": effect})
        if effect == everything:
            break
    return {"all_sections": {"repairs": len(section_edges), "length_m": length(section_edges),
                             "effect": everything},
            "plans": plans}


def after_the_flood(graph) -> dict:
    """What a run after the flood needs: places, target node, anchors, sections and closures.

    For checks beside the ranking (pipeline.border, pipeline.coverage); build() below keeps
    the closed edges per section, which the ranking needs.
    """
    places = read_json(INTERIM / "places.json")
    target = read_json(INTERIM / "target.json")
    target_node, _, anchors = anchor(graph, places, target)
    damage = read_json(INTERIM / "damage.geojson")["features"]
    sections = {f["properties"]["id"]: to_metric(shapely.geometry.shape(f["geometry"]))
                for f in damage if f["properties"]["kind"] == "section"}
    index = EdgeIndex(graph)
    return {
        "places": places,
        "target_node": target_node,
        "anchors": anchors,
        "sections": sections,
        "closed": frozenset().union(*(index.match(g) for g in sections.values())),
        "crossings": leg_crossings(graph, places, anchors, sections),
    }


def build():
    graph = load_graph()
    places = read_json(INTERIM / "places.json")
    target = read_json(INTERIM / "target.json")
    before = {row["id"]: row["minutes_before"]
              for row in read_json(INTERIM / "baseline.json")["places"]}
    target_node, _, anchors = anchor(graph, places, target)
    damage = read_json(INTERIM / "damage.geojson")["features"]
    sections_in = [f for f in damage if f["properties"]["kind"] == "section"]

    index = EdgeIndex(graph)
    sections_metric = {f["properties"]["id"]: to_metric(shapely.geometry.shape(f["geometry"]))
                       for f in sections_in}
    section_edges = {sid: index.match(geometry) for sid, geometry in sections_metric.items()}
    crossings = leg_crossings(graph, places, anchors, sections_metric)

    rows = [{"id": p["id"], "name": p["name"], "residents": p["residents"], "lon": p["lon"],
             "lat": p["lat"], "minutes_before": before[p["id"]]} for p in places]
    result = compute(graph, target_node, anchors, rows, section_edges, crossings)
    lengths = {f["properties"]["id"]: f["properties"]["length_m"] for f in sections_in}
    plans = repair_plans(graph, target_node, anchors, result["places"], section_edges, lengths,
                         crossings)

    by_id = {s["id"]: s for s in result["sections"]}
    sections_out = []
    for f in sorted(sections_in, key=lambda f: by_id[f["properties"]["id"]]["rank"]):
        props, computed = f["properties"], by_id[f["properties"]["id"]]
        sections_out.append({
            "id": props["id"], "rank": computed["rank"], "name": props["name"],
            "grade": props["grade"], "length_m": props["length_m"],
            "source_id": props["source_id"], "place_ids": computed["place_ids"],
            "if_rebuilt": computed["if_rebuilt"], "geometry": f["geometry"],
        })
    warnings = [{"id": f["properties"]["id"], "grade": f["properties"]["grade"],
                 "source_id": f["properties"]["source_id"], "geometry": f["geometry"]}
                for f in damage if f["properties"]["kind"] == "warning"]
    unobserved = [{"id": f["properties"]["id"], "name": f["properties"]["name"],
                   "label": f["properties"]["label"], "geometry": f["geometry"]}
                  for f in damage if f["properties"]["kind"] == "unobserved"]
    document = {
        "scenario": {"id": "klodzko-valley-2024-09",
                     "title": "Flood, Klodzko valley, September 2024"},
        "target": {k: target[k] for k in ("id", "name", "lon", "lat")},
        "sources": read_json(INTERIM / "sources.json"),
        "summary": result["summary"],
        "places": [{k: p[k] for k in ("id", "name", "residents", "lon", "lat", "minutes_before",
                                      "minutes_after", "access")} for p in result["places"]],
        "sections": sections_out,
        "warnings": warnings,
        "unobserved": unobserved,
        "repair_plans": plans,
    }
    diagnostics = {s["id"]: (s["edges"], s["score"]) for s in result["sections"]}
    return document, diagnostics


def main() -> None:
    document, diagnostics = build()
    write_json(SCENARIO, document)
    summary = document["summary"]
    zero = [sid for sid, (_, s) in diagnostics.items() if s == 0]
    unmatched = [sid for sid, (edges, _) in diagnostics.items() if edges == 0]
    print(f"scenario.json: {SCENARIO.stat().st_size / 1e3:.0f} kB; summary {summary}")
    print(f"sections {len(diagnostics)}: zero benefit {len(zero)}, of them on no routable road "
          f"{len([s for s in zero if s in unmatched])}")
    for s in document["sections"][:10]:
        print(f"  #{s['rank']} {s['id']} {s['name']} {s['length_m']} m {s['if_rebuilt']} "
              f"places {s['place_ids']}")
    plans = document["repair_plans"]
    print(f"repair plans: all {plans['all_sections']}")
    for plan in plans["plans"]:
        print(f"  {plan['repairs']}: {plan['section_ids']} {plan['length_m']} m {plan['effect']} "
              f"places {plan['place_ids']}")
    for p in document["places"]:
        if p["access"] != "unchanged":
            print(f"  {p['id']} {p['name']} {p['residents']} {p['minutes_before']} -> "
                  f"{p['minutes_after']} {p['access']}")


if __name__ == "__main__":
    main()
