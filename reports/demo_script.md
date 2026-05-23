# WebShield-ATO Phase-II PoC Demo Script

## 1. Opening Pitch, 20 Seconds

WebShield-ATO protects internet banking after the password check. The core message is simple: valid credentials are not enough. The system continuously evaluates privacy-safe browser behavior, navigation, context, beneficiary actions, and payment risk, then adapts the policy from allow to step-up, delay, or block.

## 2. Scenario 1: Genuine User

Select **Genuine User** in the demo scenario panel.

Log in with the normal login button. Open the telemetry panel and point out that only metadata appears: page id, field bucket, key bucket, timing, and normalized pointer signals. No raw password or typed text is stored.

Expected story: natural behavior, low risk score, policy action is allow. The bank proceeds silently while continuing to monitor the session.

## 3. Scenario 2: Stolen Credentials

Select **Stolen Credentials** or click **Suspicious Login Demo**.

Explain that the attacker has valid credentials, but the session looks wrong: password paste marker, new-device marker, fast completion, and suspicious demo context. Open the risk dashboard and show the score moving into the step-up range.

Expected story: credentials pass, but the bank asks for OTP/device confirmation or stronger verification before sensitive actions.

## 4. Scenario 3: Post-Login Fraud

Select **Post-Login Fraud**.

Go to beneficiaries and add a mock payee, or go directly to transfer and click **High-Risk Transfer Demo**. Explain the combined risk: new beneficiary, high amount, fast login-to-transfer path, and direct navigation.

Expected story: risk reaches delay/block range. The bank applies a cooling period, blocks the action, or escalates to fraud operations.

## 5. Privacy Explanation

WebShield-ATO is designed around data minimization. It does not store raw passwords, OTPs, typed sensitive text, full account numbers, or real payment instructions. It stores event metadata, safe field buckets, key buckets, timing features, normalized pointer coordinates, route categories, and derived risk features.

## 6. Technical Architecture Explanation

The frontend banking demo emits privacy-safe telemetry through the browser SDK. The FastAPI backend receives telemetry windows, validates the privacy contract, stores events in memory for the PoC, extracts behavior/navigation/payment features, and runs deterministic rule-based scoring. The dashboard visualizes the final score, sub-scores, reason codes, timeline, and policy action.

## 7. Closing Impact Statement

The demo shows why account-takeover defense must continue after login. WebShield-ATO can let genuine users proceed smoothly, challenge suspicious credential use, and delay or block post-login fraud before money leaves the account.
