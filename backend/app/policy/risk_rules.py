from app.models.risk import RiskResponse, RiskSubScores


def _cap(score):
    return min(max(float(score), 0.0), 100.0)


def _flag(features, name):
    return bool(features.get(name, False))


def _decision(final_score):
    if final_score <= 25:
        return "allow"
    if final_score <= 50:
        return "monitor"
    if final_score <= 70:
        return "soft_step_up"
    if final_score <= 85:
        return "hard_step_up"
    if final_score <= 95:
        return "delay"
    return "block"


def _reason_codes(features):
    reasons = []
    checks = [
        ("password_paste_flag", "password_paste"),
        ("fast_typing_flag", "fast_typing"),
        ("constant_key_timing_flag", "constant_key_timing"),
        ("no_mouse_activity_flag", "no_mouse_activity"),
        ("suspicious_demo_flag", "suspicious_login_demo"),
        ("direct_to_beneficiary_flag", "direct_beneficiary_path"),
        ("direct_to_transfer_flag", "direct_transfer_path"),
        ("beneficiary_added_flag", "new_beneficiary_added"),
        ("transfer_submitted_flag", "transfer_submitted"),
        ("high_risk_demo_flag", "high_risk_transfer_demo"),
    ]
    for feature_name, reason_code in checks:
        if _flag(features, feature_name):
            reasons.append(reason_code)
    return reasons


def score_risk(session_id, features):
    behavior_score = 10
    if _flag(features, "fast_typing_flag"):
        behavior_score += 20
    if _flag(features, "constant_key_timing_flag"):
        behavior_score += 20
    if _flag(features, "password_paste_flag"):
        behavior_score += 15
    behavior_score = _cap(behavior_score)

    bot_score = 5
    if _flag(features, "no_mouse_activity_flag") and features.get("key_event_count", 0) > 5:
        bot_score += 30
    if _flag(features, "constant_key_timing_flag"):
        bot_score += 25
    if features.get("paste_count", 0) >= 2:
        bot_score += 20
    if _flag(features, "suspicious_demo_flag"):
        bot_score += 25
    bot_score = _cap(bot_score)

    context_score = 10
    if _flag(features, "suspicious_demo_flag"):
        context_score += 35
    if features.get("paste_count", 0) > 0:
        context_score += 10
    context_score = _cap(context_score)

    navigation_score = 10
    if _flag(features, "direct_to_beneficiary_flag"):
        navigation_score += 25
    if _flag(features, "direct_to_transfer_flag"):
        navigation_score += 25
    if features.get("sensitive_action_count", 0) >= 2:
        navigation_score += 20
    navigation_score = _cap(navigation_score)

    payment_score = 0
    if _flag(features, "beneficiary_added_flag"):
        payment_score += 40
    if _flag(features, "transfer_submitted_flag") and _flag(features, "beneficiary_added_flag"):
        payment_score += 40
    if _flag(features, "high_risk_demo_flag"):
        payment_score += 40
    payment_score = _cap(payment_score)

    final_score = _cap(
        0.25 * behavior_score
        + 0.20 * bot_score
        + 0.20 * context_score
        + 0.15 * navigation_score
        + 0.20 * payment_score
    )
    reasons = _reason_codes(features)
    policy_action = _decision(final_score)
    explanation = (
        "Rule-based PoC score from behavior, bot, context, navigation, and payment signals."
    )
    if reasons:
        explanation = explanation + " Primary reason codes: " + ", ".join(reasons) + "."
    else:
        explanation = explanation + " No elevated demo risk reason codes were triggered."

    return RiskResponse(
        sessionId=session_id,
        finalRiskScore=round(final_score, 2),
        policyAction=policy_action,
        subScores=RiskSubScores(
            behaviorScore=round(behavior_score, 2),
            botScore=round(bot_score, 2),
            contextScore=round(context_score, 2),
            navigationScore=round(navigation_score, 2),
            paymentScore=round(payment_score, 2),
        ),
        reasonCodes=reasons,
        explanation=explanation,
    )
