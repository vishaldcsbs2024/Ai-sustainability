import math
import random
import time
from dataclasses import dataclass
from typing import List


@dataclass
class SensorState:
    """Maintains state for realistic sensor simulation"""
    temperature: float = 75.0
    vibration: float = 0.38
    power_kw: float = 400.0
    last_update: float = time.time()
    cycle_offset: float = random.uniform(0, 2 * math.pi)
    anomaly_counter: int = 0
    spike_events: int = 0


# Global state (in production, use Redis or database)
_state = SensorState()


def _calculate_time_factor() -> float:
    """Generate cyclic variation based on time (simulates daily patterns)"""
    elapsed = time.time() - _state.last_update
    _state.last_update = time.time()
    return math.sin(_state.cycle_offset + time.time() / 10)


def generate_sensor_data():
    """Generate realistic sensor data with trends and cycles"""
    time_factor = _calculate_time_factor()
    
    # Temperature: gradual drift with cyclic pattern
    temp_drift = random.uniform(-0.8, 1.2)
    _state.temperature += temp_drift + time_factor * 0.5
    _state.temperature = max(68.0, min(92.0, _state.temperature))
    
    # Vibration: responsive to temperature anomalies
    vib_drift = random.uniform(-0.02, 0.03)
    if _state.temperature > 85:
        vib_drift += 0.05  # High temp increases vibration
    _state.vibration += vib_drift
    _state.vibration = max(0.28, min(0.65, _state.vibration))
    
    # Power: correlated with temperature and vibration
    power_base = 400 + (_state.temperature - 75) * 2 + (_state.vibration - 0.38) * 100
    _state.power_kw = power_base + random.uniform(-15, 25) + time_factor * 20
    _state.power_kw = max(350.0, min(490.0, _state.power_kw))
    
    # Efficiency: inverse relationship with anomalies
    efficiency = 90 - (_state.temperature - 75) * 0.6 - (_state.vibration - 0.38) * 30
    efficiency += random.uniform(-2, 3)
    efficiency = max(65.0, min(95.0, efficiency))
    
    # Track spike events
    if _state.power_kw > 460 or _state.temperature > 86 or _state.vibration > 0.52:
        _state.spike_events += 1
    
    return {
        "temperature": round(_state.temperature, 2),
        "vibration": round(_state.vibration, 3),
        "power_kw": round(_state.power_kw, 1),
        "efficiency": round(efficiency, 1),
        "timestamp": time.time(),
    }


def generate_anomaly_score():
    """Calculate anomaly score based on sensor thresholds"""
    # Get current sensor values
    temp = _state.temperature
    vib = _state.vibration
    power = _state.power_kw
    
    # Calculate normalized deviations
    temp_score = max(0, (temp - 75) / 20)  # Normal: 75, Critical: 95
    vib_score = max(0, (vib - 0.38) / 0.3)  # Normal: 0.38, Critical: 0.68
    power_score = max(0, (power - 400) / 100)  # Normal: 400, Critical: 500
    
    # Weighted average
    score = (temp_score * 0.4 + vib_score * 0.35 + power_score * 0.25)
    score = min(1.0, max(0.0, score))
    
    # Determine status
    if score > 0.7:
        label = "critical"
        _state.anomaly_counter += 1
    elif score > 0.45:
        label = "warning"
    else:
        label = "normal"
        _state.anomaly_counter = max(0, _state.anomaly_counter - 1)
    
    return {
        "score": round(score, 3),
        "status": label,
        "contributors": {
            "temperature": round(temp_score, 3),
            "vibration": round(vib_score, 3),
            "power": round(power_score, 3),
        },
    }


def generate_predict_failure():
    """Calculate failure prediction based on sensor trends"""
    # Get anomaly score for health calculation
    anomaly = generate_anomaly_score()
    score = anomaly["score"]
    
    # Health score inversely related to anomaly
    health_score = round(100 * (1 - score * 0.8), 1)
    
    # Failure probability based on persistent anomalies
    base_prob = score * 0.6
    persistence_factor = min(1.0, _state.anomaly_counter / 10)
    failure_probability = min(0.95, base_prob + persistence_factor * 0.3)
    
    # Remaining useful life calculation
    if failure_probability < 0.3:
        rul_days = random.randint(60, 120)
    elif failure_probability < 0.6:
        rul_days = random.randint(30, 60)
    else:
        rul_days = random.randint(7, 30)
    
    # Generate contextual recommendations
    recommendations: List[str] = []
    if _state.temperature > 82:
        recommendations.append("Inspect cooling system within 48 hours")
    if _state.vibration > 0.48:
        recommendations.append("Check compressor bearings immediately")
    if _state.power_kw > 450:
        recommendations.append("Schedule load balancing for Line B")
    if anomaly["status"] == "critical":
        recommendations.append("Emergency maintenance alert - escalate to supervisor")
    if not recommendations:
        recommendations = ["All systems nominal - continue regular monitoring"]
    
    return {
        "health_score": health_score,
        "failure_probability": round(failure_probability, 3),
        "remaining_useful_life_days": rul_days,
        "models": {
            "logistic_regression": round(failure_probability, 3),
            "isolation_forest": round(score * 0.7 + random.uniform(0, 0.2), 3),
        },
        "recommendations": recommendations,
        "risk_level": anomaly["status"],
    }


def generate_dashboard_summary():
    """Generate dashboard summary with calculated metrics"""
    anomaly = generate_anomaly_score()
    
    stream_health = "stable"
    if anomaly["status"] == "critical":
        stream_health = "critical"
    elif anomaly["status"] == "warning":
        stream_health = "degraded"
    
    # Generate contextual operator note
    if _state.temperature > 85:
        note = f"High temperature detected ({_state.temperature:.1f}°C). Maintenance window recommended within 24 hours."
    elif _state.vibration > 0.5:
        note = f"Elevated vibration ({_state.vibration:.2f} mm/s). Inspect bearings within 48 hours."
    elif _state.spike_events > 5:
        note = f"{_state.spike_events} spike events detected. Monitor closely for recurring patterns."
    else:
        note = "All systems operating within normal parameters."
    
    return {
        "stream_health": stream_health,
        "spike_events": _state.spike_events,
        "operator_note": note,
        "anomaly_status": anomaly["status"],
    }


def simulate_chat_response(message: str):
    """Simulate RAG-based chat with context-aware responses"""
    message_lower = message.lower()
    
    # Context-aware responses based on current state
    if "temperature" in message_lower or "temp" in message_lower:
        if _state.temperature > 85:
            answer = f"Current temperature is {_state.temperature:.1f}°C, which is above optimal range. Check cooling system and reduce load if possible. Normal operating range: 70-82°C."
            confidence = 0.93
        else:
            answer = f"Temperature is {_state.temperature:.1f}°C, within normal range. Maintain cooling system and monitor for gradual increases."
            confidence = 0.91
        citations = ["GX-12 Manual Section 3.4 - Thermal Management", "Safety SOP 2.1"]
    
    elif "vibration" in message_lower or "bearing" in message_lower:
        if _state.vibration > 0.48:
            answer = f"Vibration at {_state.vibration:.3f} mm/s exceeds recommended threshold. Inspect compressor bearings and check alignment. Schedule maintenance immediately."
            confidence = 0.89
        else:
            answer = f"Vibration level {_state.vibration:.3f} mm/s is normal. Keep RMS vibration below 0.45 mm/s during standard loads for Line B compressors."
            confidence = 0.92
        citations = ["GX-12 Manual Section 4.2 - Vibration Limits", "Maintenance Log 2025-Q4"]
    
    elif "power" in message_lower or "energy" in message_lower:
        answer = f"Current power consumption: {_state.power_kw:.1f} kW. Optimal range is 380-440 kW. Keep spikes under 460 kW to prevent overload."
        confidence = 0.88
        citations = ["Energy Optimization Guide v2.1", "Load Management SOP"]
    
    elif "maintenance" in message_lower or "inspect" in message_lower:
        answer = "Schedule oil inspection after 250 operating hours. Check hydraulic pressure weekly. Lubricate bearings every 30 days."
        confidence = 0.94
        citations = ["GX-12 Manual Section 7.1", "Preventive Maintenance Schedule"]
    
    else:
        # Generic helpful response
        answer = "For optimal performance: maintain temperature 70-82°C, vibration below 0.45 mm/s, and power under 440 kW. Check cooling loop pressure and calibrate sensors regularly."
        confidence = 0.85
        citations = ["GX-12 Manual Overview", "Quick Reference Guide"]
    
    return {
        "answer": answer,
        "confidence": round(confidence, 2),
        "citations": citations,
    }
