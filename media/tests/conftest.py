import shutil

import pytest

ADA_FFMPEG = shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None


def pytest_collection_modifyitems(config, items):
    if ADA_FFMPEG:
        return
    lewati = pytest.mark.skip(reason="ffmpeg/ffprobe tidak ada")
    for it in items:
        if "ffmpeg" in it.keywords:
            it.add_marker(lewati)


@pytest.fixture
def proyek_kanal(tmp_path, monkeypatch):
    """Proyek kanal kosong di tmp_path; env cues dibersihkan."""
    from media import jalur

    for k in ("MEDIA_CUES", "MUI_CUES", "BMT_CUES", "MEDIA_AKAR"):
        monkeypatch.delenv(k, raising=False)
    return jalur.proyek("kanal", tmp_path)


@pytest.fixture
def proyek_belajar(tmp_path, monkeypatch):
    from media import jalur

    for k in ("MEDIA_CUES", "MUI_CUES", "BMT_CUES", "MEDIA_AKAR"):
        monkeypatch.delenv(k, raising=False)
    return jalur.proyek("belajar", tmp_path)
