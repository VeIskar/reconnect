"""How much of the roads behind the results Copernicus assessed, and why the rest was not.

Run from data/: python -m pipeline.coverage
Inputs: the EMS layers areaOfInterestA and imageFootprintA of both products, the road graph
and the T-04 to T-07 files. Output: data/interim/coverage.geojson.

The roads behind the results are the routes after the flood: for every place with a route, the
fastest road path from its best access point to the hospital with the Destroyed sections
closed (as in T-07). Each metre of them is assessed (inside an area of interest), not analysed
(inside an area of interest, in a part the EMS product marks "Not Analysed") or outside the
assessed areas. Only the first was observed; the other two are routed as open by SPEC.
"""

import networkx as nx
import shapely
from pyproj import Transformer
from shapely.geometry import shape

from pipeline.common import INTERIM, METRIC, SCENARIO, WGS84, ems_layer, read_json, write_json
from pipeline.damage import PRODUCTS, drawable, rounded, to_wgs84
from pipeline.graph import ACCESS_SPEED_KMH
from pipeline.scenario import after_the_flood, to_metric

CAUSES = ("outside the assessed areas", "not analysed")
TO_METRIC = Transformer.from_crs(WGS84, METRIC, always_xy=True)


def split_by_cause(lines, area, not_analysed) -> dict:
    """Metres of the lines that are assessed, not analysed, and outside the assessed area."""
    not_analysed = not_analysed.intersection(area)
    inside = lines.intersection(area).length
    missing = lines.intersection(not_analysed).length
    return {"assessed_m": round(inside - missing), "not_analysed_m": round(missing),
            "outside_m": round(lines.length - inside)}


def line_parts(geometry) -> list:
    """The LineString parts of any geometry, merged where they meet end to end."""
    lines = [g for g in shapely.get_parts(geometry) if g.geom_type == "LineString"]
    if not lines:
        return []
    merged = shapely.line_merge(shapely.union_all(lines))
    return [g for g in shapely.get_parts(merged) if g.length > 0]


def unassessed_pieces(lines, area, not_analysed) -> list[tuple[str, object]]:
    return ([(CAUSES[0], g) for g in line_parts(lines.difference(area))]
            + [(CAUSES[1], g) for g in line_parts(lines.intersection(
                not_analysed.intersection(area)))])


def along_warnings(routes: dict, warnings: list, within_m: float = 8.0) -> tuple[set, int]:
    """Places whose route runs along a Damaged or Possibly damaged line, and those metres.

    A warning line counts for a route when at least half of it lies within `within_m` of it,
    the same zone T-07 uses to match sections to edges.
    """
    tree = shapely.STRtree(warnings)
    places = set()
    for pid, route in routes.items():
        zone = route.buffer(within_m)
        for i in tree.query(zone, predicate="intersects"):
            if warnings[i].intersection(zone).length >= 0.5 * warnings[i].length:
                places.add(pid)
    zone = shapely.union_all(list(routes.values())).buffer(within_m)
    return places, round(sum(w.intersection(zone).length for w in warnings))


def used_routes(graph) -> dict:
    """{place id: the road path (EPSG:2180) from its best access point to the hospital}."""
    run = after_the_flood(graph)
    closed = run["closed"]

    def weight(u, v, data):
        return None if frozenset((u, v)) in closed else data["minutes"]

    reached, paths = nx.single_source_dijkstra(graph, run["target_node"], weight=weight)
    routes = {}
    for place in run["places"]:
        points = [point for point, crossed in zip(run["anchors"][place["id"]],
                                                  run["crossings"][place["id"]])
                  if not crossed and point[0] in reached]
        if not points:
            continue
        node, _ = min(points, key=lambda p: reached[p[0]] + p[1] / 1000 / ACCESS_SPEED_KMH * 60)
        if len(paths[node]) >= 2:
            routes[place["id"]] = shapely.LineString([graph.nodes[n]["xy"] for n in paths[node]])
    return routes


def read_areas():
    """Areas of interest and their "Not Analysed" parts, per product, in WGS 84."""
    import geopandas as gpd

    features = []
    for spec in PRODUCTS:
        area = gpd.read_file(ems_layer(spec["aoi"], spec["product"], "areaOfInterestA"))
        footprint = gpd.read_file(ems_layer(spec["aoi"], spec["product"], "imageFootprintA"))
        for kind, frame in (("assessed_area", area),
                            ("not_analysed", footprint[footprint["obj_type"] == "Not Analysed"])):
            for geometry in frame.to_crs(WGS84).geometry:
                features.append({"type": "Feature",
                                 "properties": {"kind": kind, "source_id": spec["id"]},
                                 "geometry": rounded(geometry)})
    return features


def warning_lines() -> list:
    return [to_metric(shape(f["geometry"])) for f in read_json(INTERIM / "damage.geojson")["features"]
            if f["properties"]["kind"] == "warning"]


def nearest_name(geometry, places) -> str:
    centre = geometry.centroid
    return min(places, key=lambda p: centre.distance(shapely.Point(p["xy"])))["name"]


def build():
    from pipeline.graph import load_graph

    area_features = read_areas()
    area = shapely.union_all([to_metric(shape(f["geometry"])) for f in area_features
                              if f["properties"]["kind"] == "assessed_area"])
    not_analysed = shapely.union_all([to_metric(shape(f["geometry"])) for f in area_features
                                      if f["properties"]["kind"] == "not_analysed"])
    routes = used_routes(load_graph())
    lines = shapely.union_all(list(routes.values()))

    places = read_json(INTERIM / "places.json")
    for p in places:
        p["xy"] = TO_METRIC.transform(p["lon"], p["lat"])
    pieces = []
    for cause, piece in unassessed_pieces(lines, area, not_analysed):
        if drawable(piece):
            pieces.append({"type": "Feature",
                           "properties": {"kind": "unassessed_route", "cause": cause,
                                          "length_m": round(piece.length),
                                          "near": nearest_name(piece, places)},
                           "geometry": rounded(to_wgs84(piece))})
    pieces.sort(key=lambda f: (f["properties"]["cause"], -f["properties"]["length_m"]))

    residents = {p["id"]: p["residents"] for p in places}
    crosses = [pid for pid, route in routes.items()
               if route.intersection(not_analysed.intersection(area)).length >= 1]
    scenario = read_json(SCENARIO)
    warned, warning_m = along_warnings(routes, warning_lines())
    summary = {
        **split_by_cause(lines, area, not_analysed),
        "places_with_a_route": len(routes),
        "residents_with_a_route": sum(residents[pid] for pid in routes),
        "residents_whose_route_crosses_not_analysed": sum(residents[pid] for pid in crosses),
        "residents_whose_route_runs_along_a_warning": sum(residents[pid] for pid in warned),
        "warning_m_along_the_routes": warning_m,
        "labelled_no_observation_m": round(sum(to_metric(shape(u["geometry"])).length
                                               for u in scenario["unobserved"])),
        "area_km2": round(area.area / 1e6, 1),
        "not_analysed_km2": round(not_analysed.intersection(area).area / 1e6, 1),
    }
    summary["route_m"] = sum(summary[k] for k in ("assessed_m", "not_analysed_m", "outside_m"))
    return {"type": "FeatureCollection", "summary": summary,
            "features": area_features + pieces}


def main() -> None:
    document = build()
    write_json(INTERIM / "coverage.geojson", document, compact=True)
    s = document["summary"]
    print(f"coverage.geojson: routes after the flood {s['route_m'] / 1000:.1f} km; assessed "
          f"{s['assessed_m'] / 1000:.1f}, not analysed {s['not_analysed_m'] / 1000:.1f}, outside "
          f"the areas {s['outside_m'] / 1000:.1f}; labelled no observation "
          f"{s['labelled_no_observation_m'] / 1000:.1f} km; {s['residents_whose_route_crosses_not_analysed']} "
          f"of {s['residents_with_a_route']} residents cross a not analysed part")


if __name__ == "__main__":
    main()
