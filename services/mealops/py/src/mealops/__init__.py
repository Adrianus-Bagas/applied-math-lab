"""MealOps: lapisan Python (kontrak instans dan solusi, decoder, generator, validator)."""

from mealops.checks import InputIssue, InvalidInputError, IssueCode, check_input, parse_instance
from mealops.decode import DecodeError, Schedule, TripSchedule, Visit, decode, decode_trip
from mealops.instance import SCHEMA_VERSION, Instance
from mealops.solution import SOLUTION_SCHEMA_VERSION, Solution, VehiclePlan

__all__ = [
    "SCHEMA_VERSION",
    "SOLUTION_SCHEMA_VERSION",
    "DecodeError",
    "InputIssue",
    "Instance",
    "InvalidInputError",
    "IssueCode",
    "Schedule",
    "Solution",
    "TripSchedule",
    "VehiclePlan",
    "Visit",
    "check_input",
    "decode",
    "decode_trip",
    "parse_instance",
]
