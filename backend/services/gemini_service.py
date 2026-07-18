"""
gemini_service.py

Service layer for generating recovery blueprints, CBT chatbot coaching
responses, slips/success nudges, and mindfulness urge surfing grounding steps.
Includes high-fidelity procedural mock systems as fallback options.
"""

import json
from typing import Optional
from google import genai
from google.genai import types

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


class GeminiService:
    """
    Handles connections to the Google Gemini model. Uses Structured Outputs
    for type-safe recovery plans, cognitive analyses, and CBT coaching.
    """

    @classmethod
    def onboard_user(
        cls,
        request: OnboardingRequest,
        api_key: Optional[str] = None
    ) -> OnboardingResponse:
        """
        Creates a custom habit recovery plan. If an API key is provided,
        calls Gemini. Otherwise, falls back to custom procedural mocks.
        """
        if api_key and api_key.strip():
            try:
                return cls._call_onboard_api(request, api_key)
            except Exception as exc:
                print(f"Gemini Onboard API failed: {exc}. Falling to mock.")
                return cls._mock_onboard(request, error_context=str(exc))
        return cls._mock_onboard(request)

    @classmethod
    def chat_coaching(
        cls,
        request: ChatRequest,
        api_key: Optional[str] = None
    ) -> ChatResponse:
        """
        Engages in CBT chatbot coaching dialogue. Falls back to mock on
        failure.
        """
        if api_key and api_key.strip():
            try:
                return cls._call_chat_api(request, api_key)
            except Exception as exc:
                print(f"Gemini Chat API failed: {exc}. Falling back to mock.")
                return cls._mock_chat(request, error_context=str(exc))
        return cls._mock_chat(request)

    @classmethod
    def log_activity_nudge(
        cls,
        request: LogActivityRequest,
        cost_per: float,
        hours_per: float,
        api_key: Optional[str] = None
    ) -> LogActivityResponse:
        """
        Provides custom positive reinforcement or reframing nudges for a log
        entry.
        """
        if api_key and api_key.strip():
            try:
                return cls._call_nudge_api(
                    request, cost_per, hours_per, api_key
                )
            except Exception as exc:
                print(
                    f"Gemini Nudge API failed: {exc}. Falling back to mock."
                )
                return cls._mock_nudge(
                    request, cost_per, hours_per, error_context=str(exc)
                )
        return cls._mock_nudge(request, cost_per, hours_per)

    @classmethod
    def generate_urge_surfing(
        cls,
        request: UrgeSurfRequest,
        api_key: Optional[str] = None
    ) -> UrgeSurfResponse:
        """
        Creates interactive grounding steps for surfing an urge.
        """
        if api_key and api_key.strip():
            try:
                return cls._call_urge_surf_api(request, api_key)
            except Exception as exc:
                print(
                    f"Gemini UrgeSurf API failed: {exc}. Falling back to mock."
                )
                return cls._mock_urge_surf(request, error_context=str(exc))
        return cls._mock_urge_surf(request)

    # API Request Callers
    @classmethod
    def _call_onboard_api(
        cls, request: OnboardingRequest, api_key: str
    ) -> OnboardingResponse:
        """
        Calls Gemini 2.5 Flash to assess and create the onboarding response.
        """
        client = genai.Client(api_key=api_key)
        triggers_str = (
            ", ".join(request.triggers)
            if request.triggers else "General triggers"
        )
        prompt = (
            "Analyze the habit and build an actionable breaking plan based "
            "on the following:\n"
            f"- Habit: {request.habit_type}\n"
            f"- Weekly Frequency: {request.frequency_per_week} times/week\n"
            f"- Cost Per Event: {request.cost_per_occurrence} USD\n"
            f"- Hours Per Event: {request.hours_per_occurrence} hours\n"
            f"- Triggers: {triggers_str}\n"
            f"- Motivation: {request.motivation_level}/10\n"
            f"- Target Goal: {request.recovery_goal}\n\n"
            "Calculate precisely:\n"
            "- Weekly Reclaimed Hours = frequency_per_week * "
            "hours_per_occurrence\n"
            "- Weekly Reclaimed Money = frequency_per_week * "
            "cost_per_occurrence\n"
        )
        system_instruction = (
            "You are an expert behavioural psychologist and addiction coach. "
            "Examine triggers and recommend three highly effective Daily "
            "Micro-Steps to disrupt cue-routine loops. "
            "Output must match OnboardingResponse schema. Ensure math for "
            "hours and money reclaimed is accurate."
        )

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=OnboardingResponse,
                system_instruction=system_instruction,
                temperature=0.3,
            )
        )
        return OnboardingResponse(**json.loads(response.text))

    @classmethod
    def _call_chat_api(
        cls, request: ChatRequest, api_key: str
    ) -> ChatResponse:
        """
        Calls Gemini 2.5 Flash for the CBT Coaching conversation.
        """
        client = genai.Client(api_key=api_key)
        history_formatted = []
        for msg in request.chat_history:
            history_formatted.append(f"{msg.sender.upper()}: {msg.text}")
        history_str = "\n".join(history_formatted)

        prompt = (
            f"User's habit: {request.habit_type}\n"
            "Dialogue History:\n"
            f"{history_str}\n"
            f"User's New Message: {request.new_message}"
        )
        system_instruction = (
            "You are an empathetic, clinical CBT coach. Help the user "
            "evaluate their cravings, thoughts, and triggers without "
            "judgement. Specifically, identify if the user displays any "
            "cognitive distortions (e.g., 'All-or-Nothing thinking', "
            "'Catastrophizing', 'Should statements', 'Discounting the "
            "positive'). If found, define the distortion in "
            "cognitive_distortion, and write a logical reframed_thought. "
            "Always include a reply. Generate a single physical "
            "micro_action that they can complete in 2 minutes to break "
            "the craving pattern. Output must fit ChatResponse schema."
        )

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ChatResponse,
                system_instruction=system_instruction,
                temperature=0.5,
            )
        )
        return ChatResponse(**json.loads(response.text))

    @classmethod
    def _call_nudge_api(
        cls,
        request: LogActivityRequest,
        cost_per: float,
        hours_per: float,
        api_key: str
    ) -> LogActivityResponse:
        """
        Calls Gemini 2.5 Flash to compute habit logging feedback and nudges.
        """
        client = genai.Client(api_key=api_key)
        mode = (
            "SLIP (relapse)"
            if request.is_slip else
            "SUCCESS (resisted urge / milestone completed)"
        )
        prompt = (
            f"Habit Type: {request.habit_type}\n"
            f"Event Type: {mode}\n"
            f"Context Details: {request.details}\n"
            f"Current Streak: {request.streak_count} clean days\n"
            f"Craving Intensity: {request.craving_intensity}/10\n\n"
            "If SUCCESS:\n"
            "  - Increment Streak: new_streak = streak_count + 1\n"
            f"  - Reclaimed Hours = new_streak * {hours_per}\n"
            f"  - Reclaimed Money = new_streak * {cost_per}\n"
            "  - Nudge should focus on neurological reward pathways healing, "
            "dopamine resensitization, and positive validation.\n"
            "If SLIP:\n"
            "  - Reset Streak: new_streak = 0\n"
            "  - Reclaimed Hours/Money are reset to 0.\n"
            "  - Nudge must be non-judgmental, warm, explain slip psychology "
            "(the abstinence violation effect), and offer encouragement to "
            "start anew."
        )
        system_instruction = (
            "You are a supportive, neurobiology-informed health counselor. "
            "Write a personalized nudge and explain the physiological or "
            "psychological changes occurring in health_index_change. "
            "Match the LogActivityResponse JSON schema precisely."
        )

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=LogActivityResponse,
                system_instruction=system_instruction,
                temperature=0.3,
            )
        )
        return LogActivityResponse(**json.loads(response.text))

    @classmethod
    def _call_urge_surf_api(
        cls, request: UrgeSurfRequest, api_key: str
    ) -> UrgeSurfResponse:
        """
        Calls Gemini 2.5 Flash to provide custom Urge Surfing exercises.
        """
        client = genai.Client(api_key=api_key)
        prompt = (
            f"Generate urge surfing steps for:\n"
            f"- Habit: {request.habit_type}\n"
            f"- Trigger Context: {request.trigger_context}\n"
            f"- Craving Intensity: {request.craving_intensity}/10"
        )
        system_instruction = (
            "You are a mindfulness guide. Design a calming, step-by-step "
            "exercise. Write 4-5 quick steps that guide them through the "
            "craving wave. Tailor steps to their habit and context. "
            "Keep steps concise. Output must match UrgeSurfResponse schema."
        )

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=UrgeSurfResponse,
                system_instruction=system_instruction,
                temperature=0.2,
            )
        )
        return UrgeSurfResponse(**json.loads(response.text))

    # Mock Implementation Fallbacks
    @classmethod
    def _mock_onboard(
        cls,
        request: OnboardingRequest,
        error_context: Optional[str] = None
    ) -> OnboardingResponse:
        """
        Generates simulated onboarding response matching schema.
        """
        h_type = request.habit_type.lower()
        freq = request.frequency_per_week
        c_per = request.cost_per_occurrence
        h_per = request.hours_per_occurrence

        saved_hours = float(freq * h_per)
        saved_money = float(freq * c_per)

        triggers_joined = (
            ", ".join(request.triggers)
            if request.triggers else "general environmental prompts"
        )

        analysis = (
            f"Your struggle with {request.habit_type} appears highly linked "
            f"to triggers like {triggers_joined}. At a weekly frequency "
            f"of {freq} times, this is a deep-seated neural pattern. Your "
            f"high motivation of {request.motivation_level}/10 is a "
            "valuable engine for change. We will focus on cognitive "
            "restructuring to disrupt cues before they become actions."
        )
        if error_context:
            analysis += (
                " (Demo Mode active: Gemini API returned error: "
                f"{error_context[:30]})"
            )

        # Tailor microsteps to habit
        if "screen" in h_type or "phone" in h_type or "social" in h_type:
            micro_steps = [
                "Establish a screen-free charging zone outside your bedroom.",
                "Replace the first 10 minutes of morning scrolling with a "
                "light physical stretch.",
                "Turn off non-essential notifications for your "
                "high-usage apps."
            ]
            milestones = [
                "Day 3: Reclaim 2 hours of evening attention",
                "Week 1: Sleep quality index improvement",
                "Month 1: Re-establish focus span in reading",
                "Month 3: Automated reflex to check phone is gone"
            ]
        elif "smok" in h_type or "vap" in h_type or "nicotine" in h_type:
            micro_steps = [
                "Delay the first puff by 15 minutes, using deep box "
                "breathing.",
                "Discard triggers: clear out all lighters, ashtrays, or "
                "devices.",
                "Carry a water bottle and take cold sips when the "
                "physical hand-to-mouth urge arises."
            ]
            milestones = [
                "Day 3: Nicotine completely cleared from bloodstream",
                "Week 1: Sensory recovery of taste and smell",
                "Month 1: Lung capacity increases up to 30%",
                "Month 3: Craving frequency drops by 80%"
            ]
        elif "sugar" in h_type or "junk" in h_type or "eat" in h_type:
            micro_steps = [
                "Clear high-sugar snacks from easy-reach drawers.",
                "Drink 250ml of water and wait 10 minutes when sweet "
                "cravings strike.",
                "Pre-portion snacks and ensure healthy snacks are visible."
            ]
            milestones = [
                "Day 3: Insulin stabilization and mood swing reduction",
                "Week 1: Palate adjustment (natural foods taste sweeter)",
                "Month 1: Mental clarity and gut microbiota improvement",
                "Month 3: Cravings for hyper-processed sugars disappear"
            ]
        else:
            micro_steps = [
                "Set a 5-minute timer and promise to work on the target "
                "task for just that duration.",
                "Establish a dedicated, single-purpose workspace free from "
                "alternate stimuli.",
                "Draft a physical checklist of today's three primary "
                "priorities before opening any browsers."
            ]
            milestones = [
                "Day 3: Complete at least one high-priority task without "
                "distraction",
                "Week 1: Focus blocks count increased by 50%",
                "Month 1: Procrastination loop recognition becomes automatic",
                "Month 3: Flow state entry is achieved under 10 minutes"
            ]

        return OnboardingResponse(
            habit_analysis=analysis,
            milestones=milestones,
            daily_micro_steps=micro_steps,
            estimated_reclaimed_weekly_hours=saved_hours,
            estimated_reclaimed_weekly_money=saved_money
        )

    @classmethod
    def _mock_chat(
        cls, request: ChatRequest, error_context: Optional[str] = None
    ) -> ChatResponse:
        """
        Generates supportive CBT coaching simulation replies.
        """
        new_msg = request.new_message.lower()
        h_type = request.habit_type.lower()

        distortion = None
        reframing = None

        if (
            "always" in new_msg or "never" in new_msg or
            "ruined" in new_msg or "failed" in new_msg or
            "fail" in new_msg
        ):
            distortion = "All-or-Nothing Thinking (Dichotomous Reasoning)"
            reframing = (
                "Instead of seeing this lapse as a total failure, view it as "
                "a single data point. One slip does not erase your previous "
                "progress. Your success is a spectrum, not binary."
            )
        elif (
            "can't stand" in new_msg or "dying" in new_msg or
            "terrible" in new_msg or "worst" in new_msg
        ):
            distortion = "Catastrophizing (Magnification)"
            reframing = (
                "While the craving feels intense and uncomfortable, it is "
                "physically safe. It will peak and dissipate like a wave. "
                "You have survived every urge you have faced so far."
            )
        elif "should" in new_msg or "must" in new_msg or "ought" in new_msg:
            distortion = "Should Statements (Rigid Rules)"
            reframing = (
                "Reframe rigid rules into preferences: 'I would prefer to "
                "stay clean, but if I struggle, I will treat myself with "
                "compassion and pivot.'"
            )
        elif (
            "feel" in new_msg and
            ("fail" in new_msg or "hopeless" in new_msg)
        ):
            distortion = "Emotional Reasoning"
            reframing = (
                "Remember that feelings are not facts. Feeling hopeless "
                "does not mean your recovery is impossible. Your progress "
                "is real, regardless of temporary mood states."
            )

        # Standard empathetic CBT coaching response
        reply = (
            "I hear how much weight you are carrying regarding your "
            f"{request.habit_type} goals. It is completely natural to "
            "experience tension when your brain's established triggers clash "
            "with your conscious goals. Cravings are not commands; they are "
            "simply temporary neural signals that will pass if we do not "
            "feed them."
        )

        if error_context:
            reply += (
                " (Note: Gemini API is currently unavailable. Operating in "
                "coaching sandbox mode.)"
            )

        micro_action = (
            "Inhale slowly for 4 seconds, hold for 4, and exhale for 6. "
            "Repeat this three times."
        )
        if "screen" in h_type or "phone" in h_type:
            micro_action = (
                "Place your device face down in another room and drink a "
                "glass of water."
            )
        elif "smok" in h_type or "vap" in h_type:
            micro_action = (
                "Hold an ice cube in your palm until it melts, focusing on "
                "the sensory temperature change."
            )
        elif "sugar" in h_type or "eat" in h_type:
            micro_action = (
                "Eat a slice of fresh lemon or walk around the block for "
                "2 minutes."
            )

        return ChatResponse(
            reply=reply,
            cognitive_distortion=distortion,
            reframed_thought=reframing,
            micro_action=micro_action
        )

    @classmethod
    def _mock_nudge(
        cls,
        request: LogActivityRequest,
        cost_per: float,
        hours_per: float,
        error_context: Optional[str] = None
    ) -> LogActivityResponse:
        """
        Generates simulated log responses based on success or slip.
        """
        h_type = request.habit_type.lower()
        is_slip = request.is_slip
        curr_streak = request.streak_count

        if is_slip:
            new_streak = 0
            hours_saved = 0.0
            money_saved = 0.0
            nudge = (
                f"You logged a slip with {request.habit_type}. Please take a "
                "deep breath. Lapses are not collapses; they are a standard, "
                "valuable learning stage in CBT-guided recovery. Use this "
                "moment to reflect on what triggered the urge (e.g. stress, "
                f"boredom, social context: '{request.details}') without "
                "judgment. Let's hit reset together and focus on the "
                "next hour."
            )
            health = (
                "Your brain is undergoing recalibration. Slipping is a "
                "temporary detour; the resilience you built in your clean "
                "streak remains stored in your prefrontal cortex."
            )
        else:
            new_streak = curr_streak + 1
            hours_saved = float(new_streak * hours_per)
            money_saved = float(new_streak * cost_per)
            nudge = (
                "Fantastic achievement! You successfully navigated a level "
                f"{request.craving_intensity} craving. By choosing a "
                "healthier alternative, you are actively starving the "
                "habit cue and rewriting your neural circuits. Celebrate "
                "this win - it strengthens your willpower muscle."
            )

            # Health index change descriptions
            if "screen" in h_type:
                health = (
                    "Melatonin regulation is normalizing; focus "
                    "neurotransmitters are replenishing."
                )
            elif "smok" in h_type or "vap" in h_type:
                health = (
                    "Carbon monoxide levels in blood have dropped; bronchial "
                    "tubes are relaxing."
                )
            elif "sugar" in h_type:
                health = (
                    "Insulin spikes are smoothing out; systemic cellular "
                    "inflammation is reducing."
                )
            else:
                health = (
                    "Prefrontal cortex executive control is strengthening; "
                    "focus threshold is rising."
                )

        if error_context:
            nudge += f" (Demo Nudge Active: API Error: {error_context[:30]})"

        return LogActivityResponse(
            nudge_message=nudge,
            streak_count=new_streak,
            hours_saved=hours_saved,
            money_saved=money_saved,
            health_index_change=health
        )

    @classmethod
    def _mock_urge_surf(
        cls, request: UrgeSurfRequest, error_context: Optional[str] = None
    ) -> UrgeSurfResponse:
        """
        Generates mindfulness urge-surfing steps.
        """
        h_type = request.habit_type.lower()

        grounding = "5-4-3-2-1 Grounding"
        steps = [
            "Acknowledge the physical urge in your body (tightness in chest, "
            "throat, or palms). Simply observe it.",
            "Locate 5 physical items in your visual field and name them.",
            "Touch 4 distinct textures (e.g. fabric, cold metal, wood).",
            "Listen carefully and isolate 3 distinct sounds.",
            "Identify 2 scents or tastes you can experience right now.",
            "Take a slow breath, realizing that cravings are wave-like "
            "neural signals. Let them peak and pass."
        ]

        if "screen" in h_type or "procrastination" in h_type:
            grounding = "Cognitive Decentering Technique"
            steps = [
                "Notice the thoughts driving you to check your screen "
                "('I'm missing out', 'I'm bored').",
                "Mentally label them: 'I am having the thought that I need "
                "to check my screen.' This detaches your identity.",
                "Inhale for 4 seconds, hold for 4, and exhale for 6.",
                "Stand up, look away from all screens, and focus on an object "
                "far across the room for 20 seconds.",
                "Give yourself permission to wait just 5 minutes before "
                "acting. Urges peak at 3-5 minutes."
            ]
        elif "smok" in h_type or "vap" in h_type or "sugar" in h_type:
            grounding = "Somatic Urge Surfing Guide"
            steps = [
                "Sit comfortably. Focus attention on where the craving feels "
                "strongest (throat, mouth, chest).",
                "Describe the physical sensation: Is it hot? Cold? Tight? "
                "Throbbing? Realize it is just physical signals.",
                "Synchronize with the breathing circle below: Breathe in "
                "deep, hold, and slowly sigh the air out.",
                "Drink 3 slow sips of water, feeling the cool temperature "
                "move down your throat.",
                "Remind yourself: 'This urge is uncomfortable, but it is "
                "temporary. I do not have to act on it.'"
            ]

        affirmation = (
            "This craving is just a chemical signal, not a command. "
            "I am the captain of my actions."
        )

        return UrgeSurfResponse(
            grounding_technique=grounding,
            steps=steps,
            duration_seconds=120,
            calming_affirmation=affirmation
        )
