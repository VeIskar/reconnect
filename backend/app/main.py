import os
from pathlib import Path

from fastapi import FastAPI, Response

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA_DIR = "backend/fixtures"

app = FastAPI(title="reconnect")


def data_dir() -> Path:
    # A relative value is read from the repository root, like the default, so it names the same
    # directory whether uvicorn starts in backend/ (README) or in frontend/ (Playwright).
    return REPO_ROOT / (os.environ.get("RECONNECT_DATA_DIR") or DEFAULT_DATA_DIR)


def file_response(name: str, media_type: str) -> Response:
    # The bytes go out as the data area wrote them: the API computes nothing (SPEC "API
    # contract"), and a large basemap is not parsed and encoded again on every request.
    return Response((data_dir() / name).read_bytes(), media_type=media_type)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/scenario")
def scenario() -> Response:
    return file_response("scenario.json", "application/json")


@app.get("/api/basemap")
def basemap() -> Response:
    return file_response("basemap.geojson", "application/geo+json")
