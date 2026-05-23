from __future__ import division

import math


KEY_EVENT_TYPES = set(["keydown", "keyup"])
MOUSE_EVENT_TYPES = set(["mousemove", "mousedown", "mouseup", "click"])
SENSITIVE_ACTION_TYPES = set(
    [
        "beneficiary_add_attempt",
        "beneficiary_added",
        "transfer_attempt",
        "transfer_submitted",
        "policy_action_displayed",
    ]
)


def _get(event, field, default=None):
    return getattr(event, field, default)


def _extra(event):
    value = _get(event, "extra", None)
    if isinstance(value, dict):
        return value
    return {}


def _mean(values):
    if not values:
        return 0.0
    return float(sum(values)) / float(len(values))


def _std(values):
    if len(values) < 2:
        return 0.0
    mean_value = _mean(values)
    variance = sum((value - mean_value) ** 2 for value in values) / float(len(values))
    return math.sqrt(variance)


def _safe_ts(event):
    try:
        return float(_get(event, "ts", 0.0) or 0.0)
    except (TypeError, ValueError):
        return 0.0


def _safe_float(value, default=None):
    if value is None:
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _mouse_speed_proxy(events):
    mouse_points = []
    for event in events:
        if _get(event, "eventType") not in MOUSE_EVENT_TYPES:
            continue
        x_norm = _safe_float(_get(event, "xNorm"))
        y_norm = _safe_float(_get(event, "yNorm"))
        if x_norm is None or y_norm is None:
            continue
        mouse_points.append((_safe_ts(event), x_norm, y_norm))

    speeds = []
    for index in range(1, len(mouse_points)):
        previous_ts, previous_x, previous_y = mouse_points[index - 1]
        current_ts, current_x, current_y = mouse_points[index]
        delta_t = max(current_ts - previous_ts, 1.0)
        distance = math.sqrt((current_x - previous_x) ** 2 + (current_y - previous_y) ** 2)
        speeds.append(distance / delta_t * 1000.0)

    return _mean(speeds)


def extract_features(events):
    events = list(events or [])
    event_types = [_get(event, "eventType", "unknown") for event in events]
    pages = [_get(event, "pageId", "unknown") for event in events if _get(event, "pageId")]
    timestamps = sorted([_safe_ts(event) for event in events if _safe_ts(event) > 0])
    key_events = [event for event in events if _get(event, "eventType") in KEY_EVENT_TYPES]
    key_deltas = [
        _safe_float(_get(event, "deltaTMs"))
        for event in key_events
        if _safe_float(_get(event, "deltaTMs")) is not None
    ]
    key_buckets = [_get(event, "keyBucket") for event in key_events]
    route_change_count = event_types.count("route_change")
    custom_action_count = len([event_type for event_type in event_types if event_type in SENSITIVE_ACTION_TYPES])
    mousemove_count = event_types.count("mousemove")
    click_count = event_types.count("click")
    mouse_event_count = len([event_type for event_type in event_types if event_type in MOUSE_EVENT_TYPES])
    paste_events = [event for event in events if _get(event, "eventType") == "paste"]
    paste_count = len(paste_events)
    password_paste_flag = any(
        _get(event, "fieldBucket") == "password" and _get(event, "pasteFlag") is True
        for event in paste_events
    )
    mean_key_delta_ms = _mean(key_deltas)
    std_key_delta_ms = _std(key_deltas)
    high_risk_demo_flag = any(_extra(event).get("high_risk_demo") is True for event in events)
    suspicious_demo_flag = any(_extra(event).get("suspicious_demo") is True for event in events)
    visited_beneficiary_page_flag = "beneficiary_management" in pages
    visited_transfer_page_flag = "transfer" in pages
    transfer_submitted_flag = "transfer_submitted" in event_types
    beneficiary_added_flag = "beneficiary_added" in event_types
    sensitive_action_count = len(
        [event_type for event_type in event_types if event_type in SENSITIVE_ACTION_TYPES]
    )
    direct_to_beneficiary_flag = beneficiary_added_flag and (
        route_change_count <= 1 or "dashboard" not in pages
    )
    direct_to_transfer_flag = transfer_submitted_flag and (
        route_change_count <= 1 or "dashboard" not in pages
    )

    return {
        "total_events": len(events),
        "unique_pages": len(set(pages)),
        "session_duration_ms": max(timestamps) - min(timestamps) if len(timestamps) >= 2 else 0.0,
        "route_change_count": route_change_count,
        "custom_action_count": custom_action_count,
        "key_event_count": len(key_events),
        "mean_key_delta_ms": mean_key_delta_ms,
        "std_key_delta_ms": std_key_delta_ms,
        "backspace_count": key_buckets.count("backspace"),
        "enter_count": key_buckets.count("enter"),
        "paste_count": paste_count,
        "password_paste_flag": password_paste_flag,
        "fast_typing_flag": len(key_deltas) >= 4 and mean_key_delta_ms > 0 and mean_key_delta_ms < 55,
        "constant_key_timing_flag": len(key_deltas) >= 6 and std_key_delta_ms < 8,
        "mousemove_count": mousemove_count,
        "click_count": click_count,
        "mean_mouse_speed_proxy": _mouse_speed_proxy(events),
        "mouse_activity_flag": mouse_event_count > 0,
        "no_mouse_activity_flag": mouse_event_count == 0,
        "visited_beneficiary_page_flag": visited_beneficiary_page_flag,
        "visited_transfer_page_flag": visited_transfer_page_flag,
        "direct_to_beneficiary_flag": direct_to_beneficiary_flag,
        "direct_to_transfer_flag": direct_to_transfer_flag,
        "sensitive_action_count": sensitive_action_count,
        "transfer_submitted_flag": transfer_submitted_flag,
        "beneficiary_added_flag": beneficiary_added_flag,
        "high_risk_demo_flag": high_risk_demo_flag,
        "suspicious_demo_flag": suspicious_demo_flag,
    }
