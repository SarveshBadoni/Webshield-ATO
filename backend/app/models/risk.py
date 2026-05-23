from typing import List

from pydantic import Field, create_model


RiskSubScores = create_model(
    "RiskSubScores",
    behaviorScore=(float, 0.0),
    botScore=(float, 0.0),
    contextScore=(float, 0.0),
    navigationScore=(float, 0.0),
    paymentScore=(float, 0.0),
)

RiskResponse = create_model(
    "RiskResponse",
    sessionId=(str, ...),
    finalRiskScore=(float, ...),
    policyAction=(str, ...),
    subScores=(RiskSubScores, ...),
    reasonCodes=(List[str], Field(default_factory=list)),
    explanation=(str, ...),
)
