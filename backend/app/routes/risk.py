from fastapi import APIRouter

from app.features.extractors import extract_features
from app.policy.risk_rules import score_risk
from app.services.session_store import get_events


router = APIRouter(prefix="/api/risk", tags=["risk"])


@router.get("/session/{session_id}")
def get_session_risk(session_id):
    events = get_events(session_id)
    features = extract_features(events)
    return score_risk(session_id, features)


@router.get("/features/{session_id}")
def get_session_features(session_id):
    events = get_events(session_id)
    return extract_features(events)
