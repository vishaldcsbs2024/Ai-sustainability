from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from models.schemas import ChatRequest, ChatResponse
from services.simulators import (
    generate_anomaly_score,
    generate_dashboard_summary,
    generate_predict_failure,
    generate_sensor_data,
    simulate_chat_response,
)

app = FastAPI(title="GreenGuard AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/sensor-data")
def sensor_data():
    return generate_sensor_data()


@app.get("/anomaly-score")
def anomaly_score():
    return generate_anomaly_score()


@app.get("/predict-failure")
def predict_failure():
    return generate_predict_failure()


@app.get("/dashboard-summary")
def dashboard_summary():
    return generate_dashboard_summary()


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    return simulate_chat_response(request.message)


@app.get("/health")
def health_check():
    """Health check endpoint for monitoring and client connectivity"""
    return {"status": "healthy", "service": "GreenGuard AI API"}


# Mount frontend static files - must be last to avoid overriding API routes
frontend_path = Path(__file__).parent.parent / "frontend"
app.mount("/", StaticFiles(directory=str(frontend_path), html=True), name="frontend")
