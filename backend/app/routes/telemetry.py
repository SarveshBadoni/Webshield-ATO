from fastapi import APIRouter

from app.features.extractors import extract_features
from app.models.telemetry import (
    ALLOWED_EVENT_TYPES,
    ALLOWED_FIELD_BUCKETS,
    ALLOWED_KEY_BUCKETS,
    TelemetryIngestResponse,
    TelemetryWindowRequest,
    event_to_dict,
    has_sensitive_extra_key,
    is_simple_extra,
)
from app.policy.risk_rules import score_risk
from app.services.session_store import append_events, clear_session, get_events


router = APIRouter(prefix="/api/telemetry", tags=["telemetry"])


def _has_query_or_fragment(value):
    return isinstance(value, str) and ("?" in value or "#" in value)


def _validate_event(event, request_session_id):
    warnings = []

    if event.sessionId != request_session_id:
        return False, ["session_id_mismatch"]

    if event.eventType not in ALLOWED_EVENT_TYPES:
        return False, ["invalid_event_type"]

    if event.fieldBucket is not None and event.fieldBucket not in ALLOWED_FIELD_BUCKETS:
        return False, ["invalid_field_bucket"]

    if event.keyBucket is not None and event.keyBucket not in ALLOWED_KEY_BUCKETS:
        return False, ["invalid_key_bucket"]

    if event.xNorm is not None and (event.xNorm < 0 or event.xNorm > 1):
        return False, ["x_norm_out_of_range"]

    if event.yNorm is not None and (event.yNorm < 0 or event.yNorm > 1):
        return False, ["y_norm_out_of_range"]

    if has_sensitive_extra_key(event.extra):
        return False, ["sensitive_extra_key_rejected"]

    if not is_simple_extra(event.extra):
        return False, ["non_scalar_extra_rejected"]

    if (
        _has_query_or_fragment(event.pageId)
        or _has_query_or_fragment(event.routeFrom)
        or _has_query_or_fragment(event.routeTo)
    ):
        warnings.append("route_query_or_fragment_removed_by_client_contract")

    return True, warnings


@router.post("/window", response_model=TelemetryIngestResponse)
def ingest_telemetry_window(payload: TelemetryWindowRequest):
    accepted_events = []
    privacy_warnings = []

    for event in payload.events:
        accepted, event_warnings = _validate_event(event, payload.sessionId)
        if accepted:
            accepted_events.append(event)
        privacy_warnings.extend(event_warnings)

    if accepted_events:
        append_events(payload.sessionId, accepted_events)

    session_events = get_events(payload.sessionId)
    risk_preview = None
    if session_events:
        features = extract_features(session_events)
        risk_preview = score_risk(payload.sessionId, features)

    return TelemetryIngestResponse(
        status="ok",
        sessionId=payload.sessionId,
        acceptedEvents=len(accepted_events),
        rejectedEvents=len(payload.events) - len(accepted_events),
        totalSessionEvents=len(session_events),
        privacyWarnings=privacy_warnings,
        riskPreview=risk_preview,
    )


@router.get("/session/{session_id}")
def get_telemetry_session(session_id):
    events = get_events(session_id)
    return {
        "sessionId": session_id,
        "totalEvents": len(events),
        "lastEvents": [event_to_dict(event) for event in events[-20:]],
        "extractedFeatures": extract_features(events),
    }


@router.delete("/session/{session_id}")
def delete_telemetry_session(session_id):
    deleted = clear_session(session_id)
    return {
        "status": "cleared" if deleted else "not_found",
        "sessionId": session_id,
    }
