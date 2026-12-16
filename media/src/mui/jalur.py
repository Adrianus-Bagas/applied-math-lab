"""Shim mui.jalur: fungsi lama di atas profil `kanal` (media.jalur). Akar dihitung saat dipanggil."""

from media.jalur import proyek as _proyek


def _p():
    return _proyek("kanal")


def episode(ep):
    return _p().folder(ep)


def kode_episode(ep):
    return _p().kode(ep)


def naskah(ep):
    return _p().naskah(ep)


def cues(ep):
    return _p().cues(ep)


def aset(ep, nama):
    return _p().aset(ep, nama)


def vo(ep):
    return _p().vo(ep)


def mentah(ep):
    return _p().mentah(ep)


def keluaran(ep):
    return _p().keluaran(ep)


def media(ep, res="1080p60"):
    return _p().render(ep, res)


def sfx(nama):
    return _p().sfx(nama)


def __getattr__(nama):  # ROOT lama
    if nama == "ROOT":
        return _p().akar
    raise AttributeError(nama)
