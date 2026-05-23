from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import risk, telemetry


app = FastAPI(title="WebShield-ATO")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(telemetry.router)
app.include_router(risk.router)


@app.get("/")
def project_info():
    return {
        "project": "WebShield-ATO",
        "description": "Internet-Banking Account-Takeover Shield PoC backend",
        "storage": "in-memory",
        "privacy": "raw passwords, OTPs, typed text, and full account numbers are not accepted",
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "project": "WebShield-ATO"}
