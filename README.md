# MindShield AI: Personalized Habit Recovery & Coaching

**MindShield AI** is an intelligent, Cognitive Behavioral Therapy (CBT) powered habit recovery web application. It is designed to help users reduce or overcome harmful habits such as excessive screen time, smoking, sugar addiction, procrastination, or impulse shopping. By utilizing Generative AI, it delivers personalized goal setting, real-time empathetic coaching, cognitive reframing, and supportive urge-surfing mechanisms.

---

## 🌟 Core Features

1.  **Habit Assessment & Onboarding Wizard**:
    *   Assess weekly frequency, triggers (stress, boredom, morning reflex, etc.), motivation levels (1-10), and target recovery goals.
    *   Calculates projected weekly hours and money saved.
    *   Generates custom timelines/milestones and three actionable trigger-disruptive daily micro-steps.
2.  **Adaptive CBT Coaching Chatbot**:
    *   Direct interactive chat companion that simulates a clinical behavior therapist.
    *   Uses Cognitive Behavioral Therapy (CBT) and Motivational Interviewing.
    *   **Cognitive Distortion Detection**: Automatically flags irrational thinking patterns in user messages (e.g. *All-or-Nothing Thinking*, *Catastrophizing*, *Should Statements*, or *Emotional Reasoning*), explains them, and provides logical cognitive reframing and a 2-minute physical distraction suggestion.
3.  **Visual Progress Dashboard**:
    *   Dynamic circular streak rings.
    *   Cumulative hours saved and financial savings counters.
    *   Active physiological recovery indices.
    *   Custom HTML5 Canvas Line Chart plotting craving logging history (Success vs. Slips) without heavy external scripts.
4.  **Urge Surfing Breathing Center**:
    *   Mindfulness grounding technique tailored to the user's immediate emotional trigger context.
    *   Interactive breathing ring expanding/contracting with pulsing guide cues (Inhale, Hold, Exhale).
    *   Grounding steps countdown timer.
5.  **Strict Accessibility Integration**:
    *   Full semantic HTML markup with screen reader labels and ARIA descriptors.
    *   Accessible keyboard tab sequences, focus states, and Escape-key close handlers.
    *   Visual scale typography controls (up to 1.3x font size).
    *   High Contrast Theme satisfying WCAG AA standard contrast ratios (>= 4.5:1).
6.  **Offline-First & Sandbox Reliability**:
    *   Progress is persisted in the browser's `localStorage` for offline access.
    *   If no Google Gemini API key is provided, the application runs on high-fidelity procedural clinical fallback mocks.

---

## ⚙️ Tech Stack & Structure

*   **Backend**: Python, FastAPI, Pydantic, Uvicorn, Google GenAI SDK.
*   **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom design system), Vanilla JavaScript (ES6+).
*   **Testing**: pytest, FastAPI TestClient.

### Project Files

```text
├── backend/
│   ├── main.py              # FastAPI server routing & static asset server
│   ├── schemas.py           # Pydantic schema contracts & validator logic
│   ├── services/
│   │   └── gemini_service.py # Google GenAI SDK interface & mock generation
│   └── tests/
│       └── test_main.py     # Endpoint and validation testing suite
├── frontend/
│   ├── index.html           # Accessible HTML framework structure
│   ├── styles.css           # Custom glassmorphic CSS design system
│   └── app.js               # Application state, canvas charts, and breathing timer
├── requirements.txt         # Python package dependencies
├── .gitignore               # Ignored files list
└── README.md                # General project documentation
```

---

## 🚀 Getting Started

### 1. Installation & Setup

Ensure you have **Python 3.10+** and **pip** installed.

Clone the repository and install the dependencies:
```bash
pip install -r requirements.txt
```

### 2. Run the Application

Start the FastAPI application process:
```bash
python -m uvicorn backend.main:app --port 8001
```

Open your browser and navigate to:
**[http://127.0.0.1:8001](http://127.0.0.1:8001)**

*Note: You can input your Google Gemini API Key in the Settings panel (stored safely in browser context) or use the Sandbox Mock mode by leaving it empty.*

### 3. Run Automated Tests

To execute the test suite, run:
```bash
python -m pytest -v backend/tests/test_main.py
```
