"""T-05: places of the valley with estimated residents from GHSL, and the target hospital."""

import json

import numpy as np
import pytest
import shapely

from pipeline.common import INTERIM
from pipeline.places import ascii_name, assign_to_nearest, populated, round_to_10

# Copernicus EMS estimated population of the assessed areas (EMSR756 product list, "stats"):
# AOI18 Ladek Zdroj GRA_PRODUCT 7,500; AOI19 Stronie Slaskie GRA_MONIT01 7,300.
COPERNICUS_RESIDENTS = 7_500 + 7_300

# The assessed areas, simplified from the "extent" of both products in the EMS product list.
AOI18 = shapely.from_wkt(
    "POLYGON ((16.895492 50.336108, 16.902681 50.350829, 16.858252 50.362731, "
    "16.771306 50.359255, 16.726795 50.371622, 16.715473 50.350939, 16.76566 50.333728, "
    "16.805811 50.330765, 16.844573 50.337315, 16.867622 50.334255, 16.881468 50.335938, "
    "16.895492 50.336108))"
)
AOI19 = shapely.from_wkt(
    "POLYGON ((16.876512 50.316191, 16.849333 50.287109, 16.820143 50.263967, "
    "16.808331 50.261009, 16.835869 50.25894, 16.859661 50.259418, 16.89884 50.244839, "
    "16.90669 50.249217, 16.914548 50.283686, 16.913663 50.303292, 16.951622 50.298729, "
    "16.977836 50.297962, 16.979732 50.301367, 16.942507 50.310006, 16.929088 50.317892, "
    "16.903882 50.31118, 16.899067 50.316968, 16.89529 50.324572, 16.876537 50.332413, "
    "16.863348 50.332823, 16.876512 50.316191))"
)


def test_nodata_and_empty_cells_hold_no_residents():
    values = np.array([-200.0, 0.0, 3.5, 12.0])

    assert populated(values).tolist() == [False, False, True, True]


def test_cells_go_to_the_nearest_place():
    cell_x, cell_y = np.array([0.0, 90.0, 110.0]), np.array([0.0, 0.0, 0.0])
    residents = np.array([5.0, 7.0, 11.0])

    totals = assign_to_nearest(cell_x, cell_y, residents, np.array([0.0, 200.0]),
                               np.array([0.0, 0.0]))

    assert totals.tolist() == [12.0, 11.0]


def test_residents_round_half_up_to_ten():
    assert [round_to_10(v) for v in (4.9, 5.0, 14.9, 15.0, 1234.0)] == [0, 10, 10, 20, 1230]


def test_names_lose_their_diacritics():
    assert ascii_name("Stronie Śląskie") == "Stronie Slaskie"
    assert ascii_name("Złoty Stok, Łączna") == "Zloty Stok, Laczna"


@pytest.fixture(scope="module")
def places():
    path = INTERIM / "places.json"
    assert path.exists(), "run: python -m pipeline.places"
    return json.loads(path.read_text(encoding="utf-8"))


def test_every_place_has_whole_tens_of_residents(places):
    assert len(places) >= 20
    assert len({p["id"] for p in places}) == len(places)
    for place in places:
        assert place["residents"] >= 0 and place["residents"] % 10 == 0, place
        assert set(place) >= {"id", "name", "residents", "lon", "lat"}


def test_the_assessed_areas_hold_the_copernicus_population_within_15_percent(places):
    assessed = shapely.union_all([AOI18, AOI19])
    total = sum(p["residents"] for p in places if shapely.contains_xy(assessed, p["lon"], p["lat"]))

    assert abs(total - COPERNICUS_RESIDENTS) <= 0.15 * COPERNICUS_RESIDENTS, total


def test_the_target_is_the_district_hospital_in_klodzko():
    target = json.loads((INTERIM / "target.json").read_text(encoding="utf-8"))

    assert target["id"] == "hospital-klodzko"
    assert 16.60 < target["lon"] < 16.70 and 50.40 < target["lat"] < 50.47
