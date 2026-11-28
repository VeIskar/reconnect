"""Download the raw sources into data/raw and record what was fetched.

Run from data/: ../backend/.venv/bin/python -m pipeline.fetch
A file already present is kept; its fetch time is the file's modification time. The log
data/raw/fetch-log.json feeds the rows of data/MANIFEST.md.
"""

import shutil
import urllib.request
import zipfile
from datetime import UTC, datetime
from pathlib import Path

from pipeline.common import RAW, sha256, write_json

EMS = "https://rapidmapping.emergency.copernicus.eu/backend/EMSR756"
PRODUCT_LIST = (
    "https://rapidmapping.emergency.copernicus.eu/backend/dashboard-api/public-activations/"
    "?code=EMSR756"
)
GHSL = (
    "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/"
    "GHS_POP_E2020_GLOBE_R2023A_54009_100/V1-0/tiles/"
)

SOURCES = [
    ("ems/EMSR756-activations.json", PRODUCT_LIST),
    ("ems/EMSR756_AOI18_GRA_PRODUCT_v1.zip",
     f"{EMS}/AOI18/GRA_PRODUCT/EMSR756_AOI18_GRA_PRODUCT_v1.zip"),
    ("ems/EMSR756_AOI19_GRA_MONIT01_v1.zip",
     f"{EMS}/AOI19/GRA_MONIT01/EMSR756_AOI19_GRA_MONIT01_v1.zip"),
    ("ghsl/GHS_POP_E2020_GLOBE_R2023A_54009_100_V1_0_R4_C20.zip",
     f"{GHSL}GHS_POP_E2020_GLOBE_R2023A_54009_100_V1_0_R4_C20.zip"),
    ("osm/dolnoslaskie-240101.osm.pbf",
     "https://download.geofabrik.de/europe/poland/dolnoslaskie-240101.osm.pbf"),
]


def download(url: str, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix(target.suffix + ".part")
    with urllib.request.urlopen(url, timeout=600) as response, partial.open("wb") as out:
        shutil.copyfileobj(response, out)
    partial.rename(target)


def unpack(archive: Path) -> None:
    folder = archive.parent / archive.stem
    if archive.parent.name == "ghsl":
        folder = archive.parent
    with zipfile.ZipFile(archive) as bundle:
        for member in bundle.namelist():
            # Never write outside the target folder.
            if member.startswith("/") or ".." in Path(member).parts:
                raise ValueError(f"unsafe path in {archive.name}: {member}")
        bundle.extractall(folder)


def main() -> None:
    log = []
    for relative, url in SOURCES:
        target = RAW / relative
        if not target.exists() or target.stat().st_size == 0:
            download(url, target)
        if target.suffix == ".zip":
            unpack(target)
        fetched = datetime.fromtimestamp(target.stat().st_mtime, UTC)
        log.append({
            "file": f"raw/{relative}",
            "url": url,
            "fetched_utc": fetched.strftime("%Y-%m-%dT%H:%MZ"),
            "bytes": target.stat().st_size,
            "sha256": sha256(target),
        })
    write_json(RAW / "fetch-log.json", log)
    for row in log:
        print(row["file"], row["fetched_utc"], row["sha256"][:12])


if __name__ == "__main__":
    main()
