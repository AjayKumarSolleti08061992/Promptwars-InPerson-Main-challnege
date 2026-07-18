"""
test_main.py

Test suite for MindShield AI Recovery backend. Verifies routing, Pydantic
constraints, CBT mock responders, and validation exception handlers.
"""

from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health_endpoint():
    """
    Verifies that the server health check is functional.
    """
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_onboard_validation_error():
    """
    Verifies that invalid onboard requests (e.g., motivation level > 10,
    negative weekly frequency) trigger Pydantic validation errors (422).
    """
    invalid_payload = {
        "habit_type": "Screen Time",
        "frequency_per_week": -5,  # Invalid: negative frequency
        "cost_per_occurrence": 0.0,
        "hours_per_occurrence": 2.0,
        "triggers": ["Boredom"],
        "motivation_level": 11,    # Invalid: > 10 motivation scale
        "recovery_goal": "Reduce screen time"
    }
    response = client.post("/api/onboard", json=invalid_payload)
    assert response.status_code == 422
    data = response.json()
    assert "detail" in data
    assert "errors" in data


def test_onboard_success():
    """
    Verifies that a valid onboard request returns correct schema attributes.
    """
    valid_payload = {
        "habit_type": "Smoking",
        "frequency_per_week": 14,
        "cost_per_occurrence": 8.50,
        "hours_per_occurrence": 0.25,
        "triggers": ["Stress", "Social settings"],
        "motivation_level": 9,
        "recovery_goal": "Complete cessation"
    }
    response = client.post("/api/onboard", json=valid_payload)
    assert response.status_code == 200
    data = response.json()
    assert "habit_analysis" in data
    assert len(data["milestones"]) > 0
    assert len(data["daily_micro_steps"]) == 3
    assert data["estimated_reclaimed_weekly_hours"] == 3.5
    assert data["estimated_reclaimed_weekly_money"] == 119.0


def test_chat_coaching():
    """
    Verifies chatbot session endpoints.
    """
    payload = {
        "habit_type": "Sugar",
        "chat_history": [
            {"sender": "user", "text": "I really want to eat some chocolate."},
            {
                "sender": "ai",
                "text": "Cravings are temporary waves. Let's redirect."
            }
        ],
        "new_message": (
            "It's so hard, I feel like I'm going to fail completely."
        )
    }
    response = client.post("/api/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    # Should identify All-or-Nothing thinking from the phrase "fail completely"
    assert data["cognitive_distortion"] is not None
    assert "All-or-Nothing" in data["cognitive_distortion"]
    assert data["reframed_thought"] is not None
    assert "micro_action" in data


def test_log_activity_success():
    """
    Verifies that a success activity log increments streak and computes gains.
    """
    payload = {
        "habit_type": "Sugar",
        "is_slip": False,
        "details": "Resisted eating a donut at the office kitchen.",
        "streak_count": 3,
        "craving_intensity": 7
    }
    # Pass cost and hour parameters as query params
    response = client.post(
        "/api/log-activity?cost_per=3.50&hours_per=0.5",
        json=payload
    )
    assert response.status_code == 200
    data = response.json()
    assert data["streak_count"] == 4  # 3 + 1
    assert data["hours_saved"] == 2.0  # 4 * 0.5
    assert data["money_saved"] == 14.0  # 4 * 3.50
    assert "nudge_message" in data
    assert "health_index_change" in data


def test_log_activity_slip():
    """
    Verifies that a slip log resets streak count and savings.
    """
    payload = {
        "habit_type": "Procrastination",
        "is_slip": True,
        "details": "Spent 2 hours scrolling reels instead of writing code.",
        "streak_count": 8,
        "craving_intensity": 9
    }
    response = client.post(
        "/api/log-activity?cost_per=0.0&hours_per=2.0",
        json=payload
    )
    assert response.status_code == 200
    data = response.json()
    assert data["streak_count"] == 0
    assert data["hours_saved"] == 0.0
    assert data["money_saved"] == 0.0
    assert "nudge_message" in data


def test_urge_surfing():
    """
    Verifies immediate mindfulness grounding endpoint routing.
    """
    payload = {
        "habit_type": "Smoking",
        "trigger_context": "Stressed in traffic",
        "craving_intensity": 8
    }
    response = client.post("/api/urge-surf", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "grounding_technique" in data
    assert len(data["steps"]) > 0
    assert "calming_affirmation" in data


def test_onboard_invalid_motivation_level():
    """
    Verifies that motivation level must be between 1 and 10.
    """
    payload = {
        "habit_type": "Screen Time",
        "frequency_per_week": 5,
        "cost_per_occurrence": 0.0,
        "hours_per_occurrence": 1.0,
        "triggers": ["Boredom"],
        "motivation_level": 0,  # Invalid: below 1
        "recovery_goal": "Limit scrolling"
    }
    response = client.post("/api/onboard", json=payload)
    assert response.status_code == 422

    payload["motivation_level"] = 11  # Invalid: above 10
    response = client.post("/api/onboard", json=payload)
    assert response.status_code == 422


def test_onboard_invalid_hours_range():
    """
    Verifies that hours lost per occurrence must be between 0 and 24.
    """
    payload = {
        "habit_type": "Smoking",
        "frequency_per_week": 10,
        "cost_per_occurrence": 5.0,
        "hours_per_occurrence": 25.0,  # Invalid: > 24 hours in a day
        "triggers": ["Stress"],
        "motivation_level": 8,
        "recovery_goal": "Stop smoking"
    }
    response = client.post("/api/onboard", json=payload)
    assert response.status_code == 422

    payload["hours_per_occurrence"] = -1.0  # Invalid: negative hours
    response = client.post("/api/onboard", json=payload)
    assert response.status_code == 422


def test_log_activity_invalid_craving():
    """
    Verifies that craving intensity must be between 1 and 10 in log activity.
    """
    payload = {
        "habit_type": "Sugar",
        "is_slip": False,
        "details": "Felt craving but drank water.",
        "streak_count": 2,
        "craving_intensity": 11  # Invalid: > 10
    }
    response = client.post("/api/log-activity", json=payload)
    assert response.status_code == 422

    payload["craving_intensity"] = 0  # Invalid: < 1
    response = client.post("/api/log-activity", json=payload)
    assert response.status_code == 422


def test_urge_surf_invalid_craving():
    """
    Verifies that craving intensity must be between 1 and 10 in urge surf
    requests.
    """
    payload = {
        "habit_type": "Sugar",
        "trigger_context": "Bored",
        "craving_intensity": 15  # Invalid: > 10
    }
    response = client.post("/api/urge-surf", json=payload)
    assert response.status_code == 422
