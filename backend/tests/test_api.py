import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"

client = TestClient(app)


def read_fixture(name: str):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


@pytest.fixture(autouse=True)
def default_data_dir(monkeypatch):
    # A shell that exports the real data directory must not change what these tests read.
    monkeypatch.delenv("RECONNECT_DATA_DIR", raising=False)


def test_scenario_returns_the_fixture_as_written():
    response = client.get("/api/scenario")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/json"
    assert response.json() == read_fixture("scenario.json")


def test_basemap_returns_a_feature_collection_of_roads():
    response = client.get("/api/basemap")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/geo+json"
    basemap = response.json()
    assert basemap == read_fixture("basemap.geojson")
    assert basemap["type"] == "FeatureCollection"
    assert len(basemap["features"]) >= 8
    for feature in basemap["features"]:
        assert feature["type"] == "Feature"
        assert {"road_class", "name"} <= set(feature["properties"])
        assert feature["geometry"]["type"] == "LineString"
        assert len(feature["geometry"]["coordinates"]) >= 2


def test_data_dir_setting_points_the_api_at_another_directory(tmp_path, monkeypatch):
    other_scenario = {"scenario": {"id": "other"}}
    other_basemap = {"type": "FeatureCollection", "features": []}
    (tmp_path / "scenario.json").write_text(json.dumps(other_scenario), encoding="utf-8")
    (tmp_path / "basemap.geojson").write_text(json.dumps(other_basemap), encoding="utf-8")
    monkeypatch.setenv("RECONNECT_DATA_DIR", str(tmp_path))

    assert client.get("/api/scenario").json() == other_scenario
    assert client.get("/api/basemap").json() == other_basemap


def test_relative_data_dir_is_read_from_the_repository_root(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("RECONNECT_DATA_DIR", "backend/fixtures")

    response = client.get("/api/scenario")

    assert response.status_code == 200
    assert response.json() == read_fixture("scenario.json")
