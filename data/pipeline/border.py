"""Edge of the model at the Czech border: Czech roads in the graph and routes through Czechia.

Run from data/: python -m pipeline.border
Inputs: the OSM extract (the Lower Silesia voivodeship and the national border ways),
data/processed/basemap.geojson and the T-04 to T-06 files in data/interim. Output:
data/interim/border.json.

The basemap box reaches into Czechia, but the Lower Silesia extract holds Czech roads only near
the border, cut where the extract ends. A graph node is on the Czech side when it lies outside
the voivodeship and the nearest point of the voivodeship boundary lies on the national border;
otherwise it is on the Opolskie side. A fragment of Czech-side road can carry a route through
Czechia only when it meets the Polish roads at two gates or more. Two bounds test whether the
missing Czech network matters: the minutes without any Czech road, and the minutes with a
straight road at LINK_KMH between every two gates (faster than any road over the mountains).
"""

import itertools
import math

import networkx as nx
import numpy as np
import osmium
import shapely
import shapely.ops

from pipeline.common import INTERIM, OSM_EXTRACT, VALLEY_BBOX, read_json, write_json
from pipeline.graph import anchor
from pipeline.scenario import EdgeIndex, leg_crossings, minutes_at, to_metric

VOIVODESHIP_TERC = "02"  # wojewodztwo dolnoslaskie
ON_BORDER_DEG = 1e-6
LINK_KMH = 70  # the optimistic test link: a straight line between two gates at this speed


def read_borders(path=OSM_EXTRACT):
    """The voivodeship polygon and the national border ways near the valley, in WGS 84."""
    wkb = osmium.geom.WKBFactory()
    voivodeship = None
    processor = osmium.FileProcessor(str(path)).with_areas(
        osmium.filter.TagFilter(("boundary", "administrative")))
    for entity in processor:
        if (entity.is_area() and entity.tags.get("admin_level") == "4"
                and entity.tags.get("teryt:terc") == VOIVODESHIP_TERC):
            voivodeship = shapely.from_wkb(bytes.fromhex(wkb.create_multipolygon(entity)))
    if voivodeship is None:
        raise RuntimeError("the voivodeship boundary is not in the extract")

    near = shapely.box(*VALLEY_BBOX).buffer(0.1)
    lines = []
    processor = osmium.FileProcessor(str(path), osmium.osm.NODE | osmium.osm.WAY) \
        .with_locations().with_filter(osmium.filter.TagFilter(("admin_level", "2")))
    for way in processor:
        if way.is_way() and way.tags.get("boundary") == "administrative":
            line = shapely.from_wkb(bytes.fromhex(wkb.create_linestring(way)))
            if line.intersects(near):
                lines.append(line)
    if not lines:
        raise RuntimeError("the national border is not in the extract")
    return voivodeship, shapely.union_all(lines)


def czech_side(nodes, voivodeship, national) -> set:
    """The (lon, lat) nodes outside the voivodeship whose nearest boundary is the national one."""
    nodes = list(nodes)
    inside = shapely.contains_xy(voivodeship, np.array([n[0] for n in nodes]),
                                 np.array([n[1] for n in nodes]))
    boundary = voivodeship.boundary
    result = set()
    for node, is_inside in zip(nodes, inside):
        if is_inside:
            continue
        nearest, _ = shapely.ops.nearest_points(boundary, shapely.Point(node))
        if national.distance(nearest) <= ON_BORDER_DEG:
            result.add(node)
    return result


def fragments(graph: nx.Graph, czech: set) -> list[dict]:
    """Connected pieces of Czech-side road, each with the Polish nodes it meets (its gates)."""
    edges = [(u, v) for u, v in graph.edges if u in czech or v in czech]
    roads = graph.edge_subgraph(edges)
    pieces = []
    for component in nx.connected_components(roads):
        metres = sum(d["length_m"] for _, _, d in roads.subgraph(component).edges(data=True))
        pieces.append({"km": round(metres / 1000, 1),
                       "gates": sorted([list(n) for n in component if n not in czech])})
    return sorted(pieces, key=lambda p: (-p["km"], p["gates"]))


def linked(graph: nx.Graph, gates) -> nx.Graph:
    """A copy of the graph with a straight road at LINK_KMH between every pair of gates."""
    result = graph.copy()
    for a, b in itertools.combinations(gates, 2):
        (xa, ya), (xb, yb) = graph.nodes[a]["xy"], graph.nodes[b]["xy"]
        metres = math.hypot(xa - xb, ya - yb)
        result.add_edge(a, b, length_m=metres, minutes=metres / 1000 / LINK_KMH * 60,
                        road_class="test link", osm_id=0, name=None, bridge=False)
    return result


def without(graph: nx.Graph, czech: set) -> nx.Graph:
    """A copy of the graph with every Czech-side node and its roads removed."""
    result = graph.copy()
    result.remove_nodes_from(czech)
    return result


def minutes_before_and_after(graph: nx.Graph) -> tuple[dict, dict]:
    """Whole drive minutes of every place before the flood and after it, as in T-07."""
    places = read_json(INTERIM / "places.json")
    target = read_json(INTERIM / "target.json")
    target_node, _, anchors = anchor(graph, places, target)
    damage = read_json(INTERIM / "damage.geojson")["features"]
    sections = {f["properties"]["id"]: to_metric(shapely.geometry.shape(f["geometry"]))
                for f in damage if f["properties"]["kind"] == "section"}
    index = EdgeIndex(graph)
    closed = frozenset().union(*(index.match(geometry) for geometry in sections.values()))
    crossings = leg_crossings(graph, places, anchors, sections)
    before = minutes_at(graph, target_node, anchors, frozenset())
    after = minutes_at(graph, target_node, anchors, closed, frozenset(sections), crossings)
    return before, after


def nearest_place(node, places) -> str:
    lon, lat = node
    scale = math.cos(math.radians(lat))
    place = min(places, key=lambda p: ((p["lon"] - lon) * scale) ** 2 + (p["lat"] - lat) ** 2)
    km = math.hypot((place["lon"] - lon) * scale, place["lat"] - lat) * 111.2
    return f"{place['name']}, {km:.1f} km"


def build():
    from pipeline.graph import load_graph

    graph = load_graph()
    voivodeship, national = read_borders()
    czech = czech_side(graph.nodes, voivodeship, national)
    pieces = fragments(graph, czech)
    places = read_json(INTERIM / "places.json")
    for piece in pieces:
        piece["gate_near"] = [nearest_place(tuple(gate), places) for gate in piece["gates"]]
    gates = [tuple(gate) for piece in pieces for gate in piece["gates"]]
    plain = minutes_before_and_after(graph)

    def changed(other):
        return sorted(pid for pid in plain[0]
                      if (plain[0][pid], plain[1][pid]) != (other[0][pid], other[1][pid]))

    return {
        "czech_km": round(sum(p["km"] for p in pieces), 1),
        "fragments_with_two_gates_or_more": sum(1 for p in pieces if len(p["gates"]) >= 2),
        "places_changed_without_czech_roads": changed(
            minutes_before_and_after(without(graph, czech))),
        "places_changed_by_a_link_between_all_gates": changed(
            minutes_before_and_after(linked(graph, gates))),
        "fragments": pieces,
        "czech_nodes": sorted([list(n) for n in czech]),
    }


def main() -> None:
    document = build()
    write_json(INTERIM / "border.json", document, compact=True)
    print(f"border.json: {document['czech_km']} km of Czech-side road in "
          f"{len(document['fragments'])} fragments; gates per fragment "
          f"{[len(p['gates']) for p in document['fragments']]}; places changed without the "
          f"Czech roads: {document['places_changed_without_czech_roads'] or 'none'}; by a link "
          f"between all gates: {document['places_changed_by_a_link_between_all_gates'] or 'none'}")
    for piece in document["fragments"]:
        if piece["gates"]:
            print(f"  {piece['km']} km, gate near {piece['gate_near']}")


if __name__ == "__main__":
    main()
