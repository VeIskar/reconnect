"""T-06: the road graph and the drive minutes from every place to the hospital before the flood.

Run from data/: python -m pipeline.graph
Input: data/processed/basemap.geojson, data/interim/places.json, data/interim/target.json.
Output: data/interim/baseline.json.

Nodes are the vertices of the basemap; two roads meet only where they share a vertex (an OSM
node), so a bridge never connects to the road below it. Every pair of consecutive vertices is
one edge with its length in EPSG:2180 and its drive time from the speed of its road class.
Roads are driven in both directions: one-way rules of town streets are ignored.
"""

import math

import networkx as nx
import numpy as np
from pyproj import Transformer

from pipeline.common import BASEMAP, INTERIM, METRIC, WGS84, read_json, write_json

# Assumed average speeds in km/h, recorded in DECISIONS.md "Event: data".
SPEEDS_KMH = {
    "motorway": 100, "motorway_link": 40, "trunk": 70, "trunk_link": 30,
    "primary": 60, "primary_link": 30, "secondary": 50, "secondary_link": 30,
    "tertiary": 40, "tertiary_link": 25, "unclassified": 30, "residential": 25,
    "living_street": 10,
}

# A place further than this from the road network has no defensible drive time.
MAX_SNAP_M = 1500
# A place reaches the network at every node within this radius of its point (and always at the
# nearest node), so a village whose centre node lies on a destroyed road keeps the roads on
# either side of the break. The leg from the place point to the node is driven at
# ACCESS_SPEED_KMH.
ACCESS_RADIUS_M = 150
ACCESS_SPEED_KMH = 20

TO_METRIC = Transformer.from_crs(WGS84, METRIC, always_xy=True)


def whole_minutes(minutes: float) -> int:
    """Half up to whole minutes: 12.5 gives 13."""
    return math.floor(minutes + 0.5)


def build_graph(features) -> nx.Graph:
    graph = nx.Graph()
    for feature in features:
        properties = feature["properties"]
        speed = SPEEDS_KMH[properties["road_class"]]
        vertices = [tuple(p) for p in feature["geometry"]["coordinates"]]
        xs, ys = TO_METRIC.transform([v[0] for v in vertices], [v[1] for v in vertices])
        for i in range(len(vertices) - 1):
            u, v = vertices[i], vertices[i + 1]
            if u == v:
                continue
            length_m = math.hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i])
            minutes = length_m / 1000 / speed * 60
            # Two ways over the same pair of nodes: keep the faster one.
            if graph.has_edge(u, v) and graph[u][v]["minutes"] <= minutes:
                continue
            graph.add_edge(u, v, length_m=length_m, minutes=minutes,
                           road_class=properties["road_class"], osm_id=properties["osm_id"],
                           name=properties.get("name") or properties.get("ref"),
                           bridge=bool(properties.get("bridge")))
    for node in graph.nodes:
        graph.nodes[node]["xy"] = TO_METRIC.transform(*node)
    return graph


def snap(graph: nx.Graph, lon: float, lat: float, candidates=None):
    """The nearest graph node to a point, and its distance in metres."""
    nodes, distances = node_distances(graph, lon, lat, candidates)
    best = int(np.argmin(distances))
    return nodes[best], float(distances[best])


def node_distances(graph: nx.Graph, lon: float, lat: float, candidates=None):
    nodes = list(candidates if candidates is not None else graph.nodes)
    xy = np.array([graph.nodes[n]["xy"] for n in nodes])
    x, y = TO_METRIC.transform(lon, lat)
    return nodes, np.hypot(xy[:, 0] - x, xy[:, 1] - y)


def access_points(graph: nx.Graph, lon: float, lat: float, candidates=None) -> list:
    """(node, metres) for every node within ACCESS_RADIUS_M, nearest first; at least one."""
    nodes, distances = node_distances(graph, lon, lat, candidates)
    order = np.argsort(distances)
    points = [(nodes[i], float(distances[i])) for i in order if distances[i] <= ACCESS_RADIUS_M]
    return points or [(nodes[int(order[0])], float(distances[order[0]]))]


def place_minutes(reached: dict, points) -> float | None:
    """Drive minutes of a place: the best of its access points, None when none is reached."""
    times = [reached[node] + metres / 1000 / ACCESS_SPEED_KMH * 60
             for node, metres in points if node in reached]
    return min(times) if times else None


def drive_minutes(graph: nx.Graph, source, closed=frozenset()) -> dict:
    """Minutes from `source` to every reachable node, with the edges in `closed` removed.

    `closed` holds edges as frozenset({u, v}). The graph is undirected, so one run from the
    target gives the drive time from every place to the target.
    """
    def weight(u, v, data):
        return None if frozenset((u, v)) in closed else data["minutes"]

    return nx.single_source_dijkstra_path_length(graph, source, weight=weight)


def anchor(graph: nx.Graph, places, target):
    """Snap the target, and give every place its access points, on the roads of the target.

    Returns the target node, its snap distance and {place id: [(node, metres), ...]}.
    """
    target_node, target_snap_m = snap(graph, target["lon"], target["lat"])
    reachable = nx.node_connected_component(graph, target_node)
    anchors = {}
    for place in places:
        points = access_points(graph, place["lon"], place["lat"], candidates=reachable)
        if points[0][1] > MAX_SNAP_M:
            raise RuntimeError(f"{place['name']} is {points[0][1]:.0f} m from the road network")
        anchors[place["id"]] = points
    return target_node, target_snap_m, anchors


def baseline(graph: nx.Graph, places, target) -> dict:
    target_node, target_snap_m, anchors = anchor(graph, places, target)
    reached = drive_minutes(graph, target_node)
    rows = []
    for place in places:
        points = anchors[place["id"]]
        minutes = place_minutes(reached, points)
        rows.append({
            "id": place["id"],
            "name": place["name"],
            "minutes_before": whole_minutes(minutes),
            "minutes_exact": round(minutes, 2),
            "snap_m": round(points[0][1]),
            "access_points": len(points),
        })
    return {"target_node": list(target_node), "target_snap_m": round(target_snap_m),
            "places": rows}


def load_graph() -> nx.Graph:
    return build_graph(read_json(BASEMAP)["features"])


def main() -> None:
    graph = load_graph()
    result = baseline(graph, read_json(INTERIM / "places.json"), read_json(INTERIM / "target.json"))
    write_json(INTERIM / "baseline.json", result)
    print(f"graph: {graph.number_of_nodes()} nodes, {graph.number_of_edges()} edges; "
          f"target snapped {result['target_snap_m']} m")
    for row in sorted(result["places"], key=lambda r: r["minutes_before"]):
        print(f"  {row['id']} {row['name']}: {row['minutes_before']} min (snap {row['snap_m']} m)")


if __name__ == "__main__":
    main()
