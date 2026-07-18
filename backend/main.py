"""
main.py

FastAPI application entry point. Configures CORS middleware, registers schemas
and exception handlers, exposes recovery coaching endpoints, and mounts the
static frontend directory.
"""

from typing import Optional
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError

from backend.schemas import (
    OnboardingRequest,
    OnboardingResponse,
    ChatRequest,
    ChatResponse,
    LogActivityRequest,
    LogActivityResponse,
    UrgeSurfRequest,
    UrgeSurfResponse
)
from backend.services.gemini_service import GeminiService

app = FastAPI(
    title="MindShield AI Recovery Companion API",
    description=(
        "Cognitive Behavioral Therapy (CBT) coaching backend "
        "powered by Google Gemini."
    ),
    version="1.0.0"
)

# Enable CORS for local cross-origin connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc: RequestValidationError):
    """
    Exception handler to catch FastAPI validation errors and format them
    nicely.
    """
    errors = exc.errors()
    formatted_errors = [
        {"field": " -> ".join(map(str, error["loc"])), "message": error["msg"]}
        for error in errors
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": "Input validation failed",
            "errors": formatted_errors
        }
    )


@app.post(
    "/api/onboard",
    response_model=OnboardingResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate personalized recovery plans and daily milestones"
)
def onboard(
    request: OnboardingRequest,
    x_gemini_key: Optional[str] = Header(default=None, alias="X-Gemini-Key")
) -> OnboardingResponse:
    """
    Creates habit breaking assessments and actionable micro-steps based on
    user profile.
    """
    try:
        response_data = GeminiService.onboard_user(
            request, api_key=x_gemini_key
        )
        return response_data
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error occurred during onboarding analysis: {str(exc)}"
        )


@app.post(
    "/api/chat",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Interact with the CBT Coaching Chatbot"
)
def chat(
    request: ChatRequest,
    x_gemini_key: Optional[str] = Header(default=None, alias="X-Gemini-Key")
) -> ChatResponse:
    """
    CBT dialogue endpoint evaluating cravings and thoughts for cognitive
    distortions.
    """
    try:
        response_data = GeminiService.chat_coaching(
            request, api_key=x_gemini_key
        )
        return response_data
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=(
                "Error occurred during chat coaching interaction: "
                f"{str(exc)}"
            )
        )


@app.post(
    "/api/log-activity",
    response_model=LogActivityResponse,
    status_code=status.HTTP_200_OK,
    summary="Log recovery milestones, slips, and cravings"
)
def log_activity(
    request: LogActivityRequest,
    cost_per: float = 0.0,
    hours_per: float = 0.0,
    x_gemini_key: Optional[str] = Header(default=None, alias="X-Gemini-Key")
) -> LogActivityResponse:
    """
    Logs slips or successes, returns progress stats, and generates
    non-judgmental CBT feedback.
    """
    try:
        response_data = GeminiService.log_activity_nudge(
            request,
            cost_per=cost_per,
            hours_per=hours_per,
            api_key=x_gemini_key
        )
        return response_data
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error occurred while logging activity nudge: {str(exc)}"
        )


@app.post(
    "/api/urge-surf",
    response_model=UrgeSurfResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve grounding instructions for intense cravings"
)
def urge_surf(
    request: UrgeSurfRequest,
    x_gemini_key: Optional[str] = Header(default=None, alias="X-Gemini-Key")
) -> UrgeSurfResponse:
    """
    Mindfulness grounding intervention for surfing cravings when urges spike.
    """
    try:
        response_data = GeminiService.generate_urge_surfing(
            request, api_key=x_gemini_key
        )
        return response_data
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=(
                "Error occurred while initiating urge surf guide: "
                f"{str(exc)}"
            )
        )


@app.get(
    "/api/health",
    status_code=status.HTTP_200_OK,
    summary="Backend Health Check"
)
def health_check():
    """
    Simple verification check that the backend service is functional.
    """
    return {"status": "healthy", "service": "MindShield AI Recovery API"}


# Serve frontend static assets from root path
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")
