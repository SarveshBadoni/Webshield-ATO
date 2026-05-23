export type PolicyAction =
  | "allowed"
  | "step-up required"
  | "delayed"
  | "blocked"
  | "allow"
  | "monitor"
  | "soft_step_up"
  | "hard_step_up"
  | "delay"
  | "block";

export type DemoScenario = "genuine_user" | "stolen_credentials" | "post_login_fraud";

export type DemoScenarioMeta = {
  id: DemoScenario;
  title: string;
  label: string;
  expectedDecision: string;
  expectedScoreRange: string;
  explanation: string;
};

export type TimelineEvent = {
  time: string;
  label: string;
  detail: string;
  tone: "good" | "watch" | "danger" | "neutral";
};

export type RiskState = {
  finalRiskScore: number;
  behaviorScore: number;
  botScore: number;
  contextScore: number;
  navigationScore: number;
  paymentScore: number;
  policyAction: PolicyAction;
  reasonCodes: string[];
  timelineEvents: TimelineEvent[];
};

export type Beneficiary = {
  id: string;
  nickname: string;
  bankName: string;
  maskedAccountNumber: string;
  ifscCode: string;
  isNew: boolean;
};

export type SessionState = {
  customerId: string;
  holderName: string;
  accountBalance: number;
  loginMode: "normal" | "suspicious";
  loggedInAt: string;
};

export type TransferDraft = {
  beneficiaryName: string;
  amount: number;
  rail: "IMPS" | "NEFT" | "RTGS" | "UPI";
  status: PolicyAction;
  reasonCodes: string[];
};

export type TelemetryEvent = {
  id: string;
  sessionId: string;
  ts: number;
  eventType: string;
  pageId: string;
  fieldBucket?: string;
  keyBucket?: string;
  deltaTMs?: number;
  xNorm?: number;
  yNorm?: number;
  scrollDeltaY?: number;
  pasteFlag?: boolean;
  autofillFlag?: boolean;
  visibilityState?: string;
  routeFrom?: string;
  routeTo?: string;
  extra?: Record<string, string | number | boolean | null>;
};

export type TelemetryState = {
  sessionId: string;
  events: TelemetryEvent[];
  isCapturing: boolean;
  lastFlushAt: number;
  eventCount: number;
};

export type RiskSubScores = {
  behaviorScore: number;
  botScore: number;
  contextScore: number;
  navigationScore: number;
  paymentScore: number;
};

export type BackendRiskResponse = {
  sessionId: string;
  finalRiskScore: number;
  policyAction: string;
  subScores: RiskSubScores;
  reasonCodes: string[];
  explanation: string;
};

export type TelemetryIngestResponse = {
  status: string;
  sessionId: string;
  acceptedEvents: number;
  rejectedEvents: number;
  totalSessionEvents: number;
  privacyWarnings: string[];
  riskPreview: BackendRiskResponse | null;
};

export type FeaturePreview = Record<string, string | number | boolean | null>;
