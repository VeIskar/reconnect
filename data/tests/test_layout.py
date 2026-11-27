from pathlib import Path

import pipeline

DATA_DIR = Path(__file__).resolve().parent.parent


def test_pipeline_package_is_imported_from_the_data_directory():
    assert Path(pipeline.__file__).resolve().parent == DATA_DIR / "pipeline"


def test_fixtures_directory_exists():
    assert (DATA_DIR / "fixtures").is_dir()
