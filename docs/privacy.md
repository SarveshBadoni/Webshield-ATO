# Privacy Principles

WebShield-ATO should minimize sensitive data collection while still supporting behavioral risk analysis.

## Do Not Store

- Raw passwords
- OTP values
- Typed sensitive text
- Full account secrets or authentication tokens

## Allowed Demo Data

Store only privacy-preserving telemetry and derived risk signals, such as:

- Timing metadata
- Event metadata
- Field bucket labels, such as `password_field` or `amount_field`
- Aggregated behavior features
- Bot/script indicators
- Contextual risk features
- Navigation and payment risk features

The system should demonstrate risk detection without capturing the sensitive contents users type into banking forms.
