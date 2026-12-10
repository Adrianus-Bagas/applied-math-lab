"""Instans benchmark Solomon VRPTW: parser, penskalaan bulat, dan BKS (MO-2.3b).

Solomon sengaja tidak dikonversi ke kontrak ``mealops.instance.v1``: horizon
C2 (3390) melewati satu hari [0, 1440), jaraknya irasional, dan tidak ada
waktu konsumsi m maupun buffer δ.
"""

from mealops.solomon.bks import (
    Bks,
    BksComparison,
    BksStatus,
    compare_to_bks,
    hierarchical_key,
    load_bks,
)
from mealops.solomon.instance import (
    SolomonCustomer,
    SolomonFormatError,
    SolomonInstance,
    load_solomon,
    parse_solomon,
)
from mealops.solomon.scaling import (
    DEFAULT_SCALE,
    ScaledSolomon,
    ceil_sqrt,
    distance_matrix,
    scale_instance,
    scaled_distance,
)
from mealops.solomon.solution import (
    SolomonSolution,
    check_covers_all,
    load_solomon_solution,
    parse_solomon_solution,
    route_distance,
    solution_distance,
)

__all__ = [
    "DEFAULT_SCALE",
    "Bks",
    "BksComparison",
    "BksStatus",
    "ScaledSolomon",
    "SolomonCustomer",
    "SolomonFormatError",
    "SolomonInstance",
    "SolomonSolution",
    "ceil_sqrt",
    "check_covers_all",
    "compare_to_bks",
    "distance_matrix",
    "hierarchical_key",
    "load_bks",
    "load_solomon",
    "load_solomon_solution",
    "parse_solomon",
    "parse_solomon_solution",
    "route_distance",
    "scale_instance",
    "scaled_distance",
    "solution_distance",
]
