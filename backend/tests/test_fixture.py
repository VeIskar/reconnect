import itertools
import json
from pathlib import Path

import pytest

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


@pytest.fixture(scope="module")
def scenario():
    return json.loads((FIXTURES / "scenario.json").read_text(encoding="utf-8"))


def score(section) -> int:
    # SPEC "Data contract": a resident whose road access is restored counts as 60 saved minutes.
    rebuilt = section["if_rebuilt"]
    return (
        rebuilt["residents_shorter_drive"] * rebuilt["minutes_saved_mean"]
        + rebuilt["residents_access_restored"] * 60
    )


def test_rank_order_equals_score_order(scenario):
    by_rank = sorted(scenario["sections"], key=lambda section: section["rank"])
    scores = [score(section) for section in by_rank]

    assert [section["rank"] for section in by_rank] == list(range(1, len(by_rank) + 1))
    assert all(higher > lower for higher, lower in itertools.pairwise(scores)), scores


def test_fixture_holds_every_case_the_demo_shows(scenario):
    sections = scenario["sections"]
    places = scenario["places"]

    assert scenario["scenario"]["title"].endswith("(sample data)")
    assert len(sections) >= 3
    assert any(section["if_rebuilt"]["residents_access_restored"] > 0 for section in sections)
    assert len(places) == 5
    assert [place["access"] for place in places].count("none") == 1
    assert {warning["grade"] for warning in scenario["warnings"]} >= {"Damaged", "Possibly damaged"}
    assert [road["label"] for road in scenario["unobserved"]] == ["no observation"]


def test_fixture_follows_the_data_contract(scenario):
    source_ids = {source["id"] for source in scenario["sources"]}
    places = scenario["places"]
    place_ids = {place["id"] for place in places}

    for place in places:
        assert place["access"] in {"unchanged", "longer", "none"}, place["id"]
        assert (place["minutes_after"] is None) == (place["access"] == "none"), place["id"]
        assert place["residents"] % 10 == 0, place["id"]
    for section in scenario["sections"]:
        assert section["grade"] == "Destroyed", section["id"]
        assert section["source_id"] in source_ids, section["id"]
        assert set(section["place_ids"]) <= place_ids, section["id"]
    for warning in scenario["warnings"]:
        assert warning["source_id"] in source_ids, warning["id"]

    summary = scenario["summary"]
    assert summary["residents_longer_drive"] == sum(
        place["residents"] for place in places if place["access"] == "longer"
    )
    assert summary["residents_no_road_access"] == sum(
        place["residents"] for place in places if place["access"] == "none"
    )


def test_extra_minutes_mean_is_a_mean_per_resident(scenario):
    longer = [place for place in scenario["places"] if place["access"] == "longer"]
    residents = sum(place["residents"] for place in longer)
    resident_minutes = sum(
        place["residents"] * (place["minutes_after"] - place["minutes_before"]) for place in longer
    )
    # Half up in whole numbers, so an exact x.5 is not lost to float rounding.
    expected = (2 * resident_minutes + residents) // (2 * residents)

    assert scenario["summary"]["extra_minutes_mean"] == expected
