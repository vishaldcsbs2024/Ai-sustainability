# GreenGuard AI - Real-Time Predictive Maintenance Platform

A full-stack demo site for an industrial AI monitoring platform that predicts equipment failure and improves energy efficiency with real-time calculations and state-based simulations.

## Features

- **Live Sensor Monitoring**: Real-time temperature, vibration, and power consumption data with trending
- **Anomaly Detection**: Calculated anomaly scores based on threshold deviations
- **Failure Prediction**: ML-based health scoring and remaining useful life estimation
- **AI Assistant**: Context-aware RAG chatbot that responds based on current sensor states
- **Dashboard Analytics**: Spike detection, stream health monitoring, and operator notes

## Structure

- backend/ - FastAPI service with stateful sensor simulation
- frontend/ - Static HTML, CSS, and JavaScript UI with Chart.js
- Dockerfile - Containerized backend

## Backend Setup

1. Create a virtual environment (optional).
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the API from the backend directory:
   ```bash
   cd backend
   uvicorn main:app --reload
   ```
4. Access the site at http://127.0.0.1:8000

API endpoints:
- GET /sensor-data - Real-time sensor values with state persistence
- GET /anomaly-score - Calculated anomaly detection
- GET /predict-failure - ML failure prediction with contextual recommendations
- GET /dashboard-summary - Stream health and spike event tracking
- POST /chat - Context-aware AI assistant responses

## Frontend Usage

The frontend is automatically served by FastAPI at http://127.0.0.1:8000

Pages:
- / - Landing page with hero and features
- /dashboard.html - Live monitoring with charts
- /predictions.html - Failure prediction analytics
- /assistant.html - AI maintenance chatbot
- /sustainability.html - Green Bharat impact metrics

## How It Works

The backend maintains stateful sensor simulation with:
- Gradual temperature drift with cyclic patterns
- Vibration correlated with temperature anomalies
- Power consumption based on equipment load
- Anomaly detection using threshold-based scoring
- Failure probability calculation from persistent anomalies
- Context-aware chat responses based on current sensor states

Updates occur every 2.5 seconds on the dashboard and 3 seconds on predictions page.

## Docker

```bash
docker build -t greenguard-ai .
docker run -p 8000:8000 greenguard-ai
```

## Notes

- Charts use Chart.js via CDN
- Live updates fetch real calculated data from the API
- Sensor state persists across requests for realistic trending
- AI assistant provides context-aware responses based on current equipment status
