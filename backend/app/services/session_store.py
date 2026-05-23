MAX_EVENTS_PER_SESSION = 5000

SESSION_EVENTS = {}


def append_events(session_id, events):
    existing_events = SESSION_EVENTS.get(session_id, [])
    combined_events = existing_events + list(events)
    SESSION_EVENTS[session_id] = combined_events[-MAX_EVENTS_PER_SESSION:]
    return SESSION_EVENTS[session_id]


def get_events(session_id):
    return list(SESSION_EVENTS.get(session_id, []))


def clear_session(session_id):
    return SESSION_EVENTS.pop(session_id, None) is not None


def get_session_count():
    return len(SESSION_EVENTS)


def get_total_event_count():
    return sum(len(events) for events in SESSION_EVENTS.values())
