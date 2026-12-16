import pytest

from media import jalur


def test_profil_kanal_dan_belajar(tmp_path, monkeypatch):
    monkeypatch.delenv("MUI_CUES", raising=False)
    monkeypatch.delenv("MEDIA_CUES", raising=False)
    k = jalur.proyek("kanal", tmp_path)
    b = jalur.proyek("belajar", tmp_path)
    assert k.kode("cabai") == tmp_path / "episodes" / "cabai" / "cabai.py"
    assert b.naskah("mg03_proyeksi") == tmp_path / "video" / "mg03_proyeksi" / "naskah.txt"
    assert k.mentah("cabai") == tmp_path / "vo" / "cabai" / "mentah"
    assert k.cues("cabai") == tmp_path / "episodes" / "cabai" / "cues.json"


@pytest.mark.parametrize("env", ["MEDIA_CUES", "MUI_CUES"])
def test_cues_pindah_ke_vo_di_vps(tmp_path, monkeypatch, env):
    monkeypatch.setenv(env, "vo")
    assert jalur.proyek("kanal", tmp_path).cues("dbd") == tmp_path / "vo" / "dbd" / "cues.json"


def test_env_lama_proyek_lain_tidak_berpengaruh(tmp_path, monkeypatch):
    monkeypatch.delenv("MEDIA_CUES", raising=False)
    monkeypatch.setenv("BMT_CUES", "vo")
    assert jalur.proyek("kanal", tmp_path).cues("dbd").parent.name == "dbd"
    assert jalur.proyek("kanal", tmp_path).cues("dbd").parent.parent.name == "episodes"


@pytest.mark.parametrize("salah", ["A", "../x", "a b", "x"])
def test_id_tidak_sah_ditolak(salah):
    with pytest.raises(jalur.GalatMedia):
        jalur.sah(salah)


def test_akar_repo_dari_env(tmp_path, monkeypatch):
    monkeypatch.setenv("MEDIA_REPO", str(tmp_path))
    monkeypatch.delenv("MEDIA_AKAR", raising=False)
    assert jalur.proyek("belajar").akar == tmp_path / "belajar"
