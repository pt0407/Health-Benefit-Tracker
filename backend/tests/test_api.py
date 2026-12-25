from fastapi.testclient import TestClient

from main import app
from models.match_result import MatchResponse
from routers.benefits import get_matcher, load_programs

client = TestClient(app)

EMPTY_MATCH = MatchResponse(matched_programs=[], total_estimated_annual_value=0,
                            total_estimated_monthly_value=0, program_count=0,
                            generated_at="2026-12-25T00:00:00Z")

SAMPLE_PROFILE = {
    "state": "TX",
    "household_size": 4,
    "annual_income": 32000,
    "income_bracket": "30-50k",
    "employment_status": "employed",
    "age": 34,
    "has_children": True,
    "children_ages": [6, 8],
    "is_pregnant": False,
    "has_disability": False,
    "insurance_status": "uninsured",
    "citizenship": "citizen",
}


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_match_returns_contract_shape():
    res = client.post("/api/match", json=SAMPLE_PROFILE)
    assert res.status_code == 200
    body = res.json()
    assert body["program_count"] == len(body["matched_programs"])
    assert {"total_estimated_annual_value", "warnings", "generated_at"} <= body.keys()


def test_match_health_false_skips_only_the_insurance_agent():
    calls = []

    class Matcher:
        def match(self, profile, include_insurance=True):
            calls.append(include_insurance)
            return EMPTY_MATCH

    app.dependency_overrides[get_matcher] = Matcher
    try:
        for url in ("/api/match", "/api/match?health=false"):
            assert client.post(url, json=SAMPLE_PROFILE).status_code == 200
    finally:
        del app.dependency_overrides[get_matcher]
    assert calls == [True, False]


def test_match_rejects_invalid_profile():
    res = client.post("/api/match", json={**SAMPLE_PROFILE, "household_size": 0})
    assert res.status_code == 422


def test_program_data_matches_schema():
    # Raises a ValidationError if any data/programs/*.json entry is malformed.
    programs = load_programs()
    ids = [p.program_id for p in programs]
    assert len(ids) == len(set(ids)), "duplicate program_id"


def test_get_program():
    assert client.get("/api/programs/snap_federal").status_code == 200
    assert client.get("/api/programs/nope").status_code == 404
