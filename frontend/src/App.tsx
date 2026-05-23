import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import TelemetryDebugPanel from "./components/TelemetryDebugPanel";
import BeneficiaryPage from "./pages/BeneficiaryPage";
import ConfirmationPage from "./pages/ConfirmationPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import RiskDashboardPage from "./pages/RiskDashboardPage";
import TransferPage from "./pages/TransferPage";
import { TelemetryProvider } from "./sdk/TelemetryProvider";
import type { Beneficiary, RiskState, SessionState, TransferDraft } from "./types";
import { baselineRisk } from "./utils/mockRisk";

const riskKey = "webshield-ato-risk";
const beneficiaryKey = "webshield-ato-beneficiaries";
const sessionKey = "webshield-ato-session";

const initialBeneficiaries: Beneficiary[] = [
  {
    id: "ben-1",
    nickname: "Rent Account",
    bankName: "National Trust Bank",
    maskedAccountNumber: "****2841",
    ifscCode: "NTBK0004821",
    isNew: false,
  },
  {
    id: "ben-2",
    nickname: "Family Savings",
    bankName: "Metro Cooperative Bank",
    maskedAccountNumber: "****7190",
    ifscCode: "MCBK0002194",
    isNew: false,
  },
];

const readStored = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};

function App() {
  const [risk, setRisk] = useState<RiskState>(() => readStored(riskKey, baselineRisk()));
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>(() =>
    readStored(beneficiaryKey, initialBeneficiaries),
  );
  const [session, setSession] = useState<SessionState | null>(() =>
    readStored<SessionState | null>(sessionKey, null),
  );
  const [lastTransfer, setLastTransfer] = useState<TransferDraft | null>(null);

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(riskKey);
    localStorage.removeItem(beneficiaryKey);
    localStorage.removeItem(sessionKey);
    localStorage.removeItem("webshield-ato-demo-scenario");
    setRisk(baselineRisk());
    setBeneficiaries(initialBeneficiaries);
    setSession(null);
    setLastTransfer(null);
  }, []);

  useEffect(() => {
    localStorage.setItem(riskKey, JSON.stringify(risk));
  }, [risk]);

  useEffect(() => {
    localStorage.setItem(beneficiaryKey, JSON.stringify(beneficiaries));
  }, [beneficiaries]);

  useEffect(() => {
    if (session) {
      localStorage.setItem(sessionKey, JSON.stringify(session));
    } else {
      localStorage.removeItem(sessionKey);
    }
  }, [session]);

  const isAuthenticated = Boolean(session);
  const protectedContext = useMemo(
    () => ({
      risk,
      setRisk,
      session,
      setSession,
      beneficiaries,
      setBeneficiaries,
      lastTransfer,
      setLastTransfer,
    }),
    [beneficiaries, lastTransfer, risk, session],
  );

  return (
    <TelemetryProvider>
      <Routes>
        <Route
          path="/"
          element={
            <LoginPage
              onResetDemo={resetDemoState}
              setRisk={setRisk}
              setSession={setSession}
            />
          }
        />
        <Route
          element={
            isAuthenticated ? (
              <Layout
                onResetDemo={resetDemoState}
                risk={risk}
                setRisk={setRisk}
                session={session}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        >
          <Route
            path="/dashboard"
            element={<DashboardPage {...protectedContext} />}
          />
          <Route
            path="/beneficiaries"
            element={<BeneficiaryPage {...protectedContext} />}
          />
          <Route
            path="/transfer"
            element={<TransferPage {...protectedContext} />}
          />
          <Route
            path="/confirmation"
            element={<ConfirmationPage lastTransfer={lastTransfer} risk={risk} />}
          />
          <Route
            path="/risk"
            element={<RiskDashboardPage risk={risk} />}
          />
        </Route>
        <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/"} replace />} />
      </Routes>
      <TelemetryDebugPanel />
    </TelemetryProvider>
  );
}

export default App;
