/**
 * app.js
 * 
 * MindShield AI Recovery client-side application manager.
 * Handles state, local storage persistence, endpoint calls, visual transitions,
 * custom canvas line charts, and grounding timers.
 */

// Application State Object
const STATE = {
    apiKey: localStorage.getItem("mindshield_gemini_key") || "",
    habitType: "",
    recoveryGoal: "",
    frequency: 0,
    costPer: 0.0,
    hoursPer: 0.0,
    triggers: [],
    motivation: 7,
    streakCount: 0,
    cumulativeHours: 0.0,
    cumulativeMoney: 0.0,
    healthIndex: "Starving triggers. Complete steps to trigger neurological resensitization.",
    dailySteps: [], // Array of { text: string, completed: boolean }
    logs: [],       // Array of { date: string, isSlip: boolean, intensity: number }
    chatHistory: [], // Array of { sender: 'user'|'ai', text: string }
    onboarded: false
};

// Breathing timer interval states
let breathingCycleInterval = null;
let urgeSurfCountdownInterval = null;

// Initialize App on DOM Content Loaded
document.addEventListener("DOMContentLoaded", () => {
    loadStateFromStorage();
    initSettingsForm();
    initAccessibilityControls();
    initNavigationTabs();
    initFormHandlers();
    initOnboardingWizard();
    initUrgeSurfingControls();
    
    // Draw initial empty graph
    drawCravingChart();
});

// ==========================================================================
// 1. Data & State Persistence
// ==========================================================================

function saveStateToStorage() {
    localStorage.setItem("mindshield_habit_type", STATE.habitType);
    localStorage.setItem("mindshield_recovery_goal", STATE.recoveryGoal);
    localStorage.setItem("mindshield_frequency", STATE.frequency.toString());
    localStorage.setItem("mindshield_cost_per", STATE.costPer.toString());
    localStorage.setItem("mindshield_hours_per", STATE.hoursPer.toString());
    localStorage.setItem("mindshield_triggers", JSON.stringify(STATE.triggers));
    localStorage.setItem("mindshield_motivation", STATE.motivation.toString());
    localStorage.setItem("mindshield_streak", STATE.streakCount.toString());
    localStorage.setItem("mindshield_cum_hours", STATE.cumulativeHours.toString());
    localStorage.setItem("mindshield_cum_money", STATE.cumulativeMoney.toString());
    localStorage.setItem("mindshield_health_idx", STATE.healthIndex);
    localStorage.setItem("mindshield_daily_steps", JSON.stringify(STATE.dailySteps));
    localStorage.setItem("mindshield_logs", JSON.stringify(STATE.logs));
    localStorage.setItem("mindshield_chat_hist", JSON.stringify(STATE.chatHistory));
    localStorage.setItem("mindshield_onboarded", STATE.onboarded.toString());
}

function loadStateFromStorage() {
    STATE.onboarded = localStorage.getItem("mindshield_onboarded") === "true";
    if (!STATE.onboarded) return;

    STATE.habitType = localStorage.getItem("mindshield_habit_type") || "";
    STATE.recoveryGoal = localStorage.getItem("mindshield_recovery_goal") || "";
    STATE.frequency = parseInt(localStorage.getItem("mindshield_frequency") || "0", 10);
    STATE.costPer = parseFloat(localStorage.getItem("mindshield_cost_per") || "0.0");
    STATE.hoursPer = parseFloat(localStorage.getItem("mindshield_hours_per") || "0.0");
    STATE.triggers = JSON.parse(localStorage.getItem("mindshield_triggers") || "[]");
    STATE.motivation = parseInt(localStorage.getItem("mindshield_motivation") || "7", 10);
    STATE.streakCount = parseInt(localStorage.getItem("mindshield_streak") || "0", 10);
    STATE.cumulativeHours = parseFloat(localStorage.getItem("mindshield_cum_hours") || "0.0");
    STATE.cumulativeMoney = parseFloat(localStorage.getItem("mindshield_cum_money") || "0.0");
    STATE.healthIndex = localStorage.getItem("mindshield_health_idx") || "Stable state.";
    STATE.dailySteps = JSON.parse(localStorage.getItem("mindshield_daily_steps") || "[]");
    STATE.logs = JSON.parse(localStorage.getItem("mindshield_logs") || "[]");
    STATE.chatHistory = JSON.parse(localStorage.getItem("mindshield_chat_hist") || "[]");

    // Enable navigation tabs if user has already onboarded
    enableTabs(true);
    
    // Update Dashboard UI values
    updateDashboardUI();
}

function resetRecoveryState() {
    if (!confirm("Are you sure you want to delete all recovery progress? This cannot be undone.")) {
        return;
    }
    localStorage.clear();
    STATE.onboarded = false;
    STATE.habitType = "";
    STATE.recoveryGoal = "";
    STATE.frequency = 0;
    STATE.costPer = 0.0;
    STATE.hoursPer = 0.0;
    STATE.triggers = [];
    STATE.motivation = 7;
    STATE.streakCount = 0;
    STATE.cumulativeHours = 0.0;
    STATE.cumulativeMoney = 0.0;
    STATE.healthIndex = "State reset.";
    STATE.dailySteps = [];
    STATE.logs = [];
    STATE.chatHistory = [];
    STATE.apiKey = "";

    // Close modals
    closeModal("modal-settings");
    enableTabs(false);
    
    // Switch to onboarding panel
    switchTab("panel-onboard");
    
    // Reset forms & output
    document.getElementById("form-onboard").reset();
    document.getElementById("onboard-output").classList.add("hidden");
    
    // Re-draw chart
    drawCravingChart();
    
    showGlobalAlert("Application state has been fully reset.", "success");
}

// ==========================================================================
// 2. Navigation & Accessibility Settings
// ==========================================================================

function initNavigationTabs() {
    const tabs = document.querySelectorAll(".nav-btn");
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            if (tab.disabled) return;
            
            // Set tab attributes
            tabs.forEach(t => {
                t.classList.remove("active");
                t.setAttribute("aria-selected", "false");
            });
            tab.classList.add("active");
            tab.setAttribute("aria-selected", "true");
            
            const targetId = tab.getAttribute("data-target");
            switchTab(targetId);
        });
    });
}

function switchTab(panelId) {
    const panels = document.querySelectorAll(".content-panel");
    panels.forEach(p => p.classList.remove("active"));
    
    const targetPanel = document.getElementById(panelId);
    if (targetPanel) {
        targetPanel.classList.add("active");
        
        // Handle specialized tab opens
        if (panelId === "panel-dash") {
            drawCravingChart();
        } else if (panelId === "panel-urge") {
            startBreathingGuide();
        } else {
            stopBreathingGuide();
        }
    }
}

function enableTabs(enabled) {
    document.getElementById("tab-dashboard").disabled = !enabled;
    document.getElementById("tab-chat").disabled = !enabled;
}

function initAccessibilityControls() {
    // High Contrast Mode Toggle
    const contrastBtn = document.getElementById("toggle-high-contrast");
    const isContrast = localStorage.getItem("mindshield_high_contrast") === "true";
    
    if (isContrast) {
        document.body.classList.add("high-contrast");
        contrastBtn.textContent = "☀️ Light Theme";
    }

    contrastBtn.addEventListener("click", () => {
        const active = document.body.classList.toggle("high-contrast");
        localStorage.setItem("mindshield_high_contrast", active.toString());
        contrastBtn.textContent = active ? "☀️ Light Theme" : "🌓 High Contrast";
    });

    // Text Sizing Selection
    const textScaleSelect = document.getElementById("settings-text-size");
    const currentScale = localStorage.getItem("mindshield_text_scale") || "normal";
    textScaleSelect.value = currentScale;
    applyTextScale(currentScale);

    textScaleSelect.addEventListener("change", (e) => {
        const scale = e.target.value;
        localStorage.setItem("mindshield_text_scale", scale);
        applyTextScale(scale);
    });
}

function applyTextScale(scale) {
    document.body.classList.remove("text-large", "text-xlarge");
    if (scale === "large") {
        document.body.classList.add("text-large");
    } else if (scale === "extra-large") {
        document.body.classList.add("text-xlarge");
    }
}

// Settings Modal controls
function initSettingsForm() {
    const settingsBtn = document.getElementById("open-settings");
    const closeBtn = document.getElementById("btn-close-settings");
    const saveBtn = document.getElementById("btn-save-settings");
    const resetBtn = document.getElementById("btn-reset-recovery");
    const modal = document.getElementById("modal-settings");
    const keyInput = document.getElementById("settings-gemini-key");

    settingsBtn.addEventListener("click", () => {
        keyInput.value = STATE.apiKey;
        openModal("modal-settings");
    });

    closeBtn.addEventListener("click", () => closeModal("modal-settings"));
    
    // Close on ESC key
    window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.classList.contains("hidden")) {
            closeModal("modal-settings");
        }
    });

    saveBtn.addEventListener("click", () => {
        STATE.apiKey = keyInput.value.trim();
        localStorage.setItem("mindshield_gemini_key", STATE.apiKey);
        closeModal("modal-settings");
        showGlobalAlert("Settings saved successfully.", "success");
    });

    resetBtn.addEventListener("click", resetRecoveryState);
}

function openModal(id) {
    const modal = document.getElementById(id);
    modal.classList.remove("hidden");
    // ARIA support focus trapping
    const closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
}

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

function showGlobalAlert(message, type = "info") {
    const banner = document.getElementById("alert-banner");
    banner.textContent = message;
    banner.className = `alert-banner animate-slide-up ${type}`;
    banner.classList.remove("hidden");
    
    // Auto-dismiss after 6 seconds
    setTimeout(() => {
        banner.classList.add("hidden");
    }, 6000);
}

// ==========================================================================
// 3. Onboarding Assessment Logic
// ==========================================================================

function initOnboardingWizard() {
    const slider = document.getElementById("onboard-motivation");
    const sliderVal = document.getElementById("motivation-value");
    
    slider.addEventListener("input", (e) => {
        sliderVal.textContent = e.target.value;
    });
}

function initFormHandlers() {
    const onboardForm = document.getElementById("form-onboard");
    const submitBtn = document.getElementById("btn-submit-onboard");
    const spinner = document.getElementById("onboard-spinner");

    onboardForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const habit = document.getElementById("onboard-habit").value;
        const goal = document.getElementById("onboard-goal").value;
        const frequency = parseInt(document.getElementById("onboard-frequency").value, 10);
        const cost = parseFloat(document.getElementById("onboard-cost").value || "0");
        const hours = parseFloat(document.getElementById("onboard-hours").value || "0");
        const motivation = parseInt(document.getElementById("onboard-motivation").value, 10);
        
        const triggerCheckboxes = document.querySelectorAll('input[name="triggers"]:checked');
        const triggers = Array.from(triggerCheckboxes).map(cb => cb.value);

        if (triggers.length === 0) {
            showGlobalAlert("Please select at least one trigger factor.", "danger");
            return;
        }

        // Setup loading state
        submitBtn.disabled = true;
        spinner.classList.remove("hidden");

        const onboardPayload = {
            habit_type: habit,
            frequency_per_week: frequency,
            cost_per_occurrence: cost,
            hours_per_occurrence: hours,
            triggers: triggers,
            motivation_level: motivation,
            recovery_goal: goal
        };

        try {
            const res = await fetch("/api/onboard", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Gemini-Key": STATE.apiKey
                },
                body: JSON.stringify(onboardPayload)
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.detail || "Server failed to process blueprint request.");
            }

            const data = await res.json();
            renderOnboardingOutput(data, onboardPayload);
            
        } catch (error) {
            console.error(error);
            showGlobalAlert(`Error generating blueprint: ${error.message}`, "danger");
        } finally {
            submitBtn.disabled = false;
            spinner.classList.add("hidden");
        }
    });

    // Proceed to Recovery Dashboard
    document.getElementById("btn-proceed-dash").addEventListener("click", () => {
        STATE.onboarded = true;
        enableTabs(true);
        saveStateToStorage();
        updateDashboardUI();
        
        // Remove active states
        document.getElementById("tab-onboarding").classList.remove("active");
        document.getElementById("tab-onboarding").setAttribute("aria-selected", "false");
        
        // Mark dashboard active
        document.getElementById("tab-dashboard").classList.add("active");
        document.getElementById("tab-dashboard").setAttribute("aria-selected", "true");
        
        switchTab("panel-dash");
        showGlobalAlert("MindShield Recovery dashboard successfully loaded!", "success");
    });
}

function renderOnboardingOutput(blueprint, payload) {
    // Save generated items into state
    STATE.habitType = payload.habit_type;
    STATE.recoveryGoal = payload.recovery_goal;
    STATE.frequency = payload.frequency_per_week;
    STATE.costPer = payload.cost_per_occurrence;
    STATE.hoursPer = payload.hours_per_occurrence;
    STATE.triggers = payload.triggers;
    STATE.motivation = payload.motivation_level;
    
    STATE.dailySteps = blueprint.daily_micro_steps.map(step => ({ text: step, completed: false }));

    // Inject text into output elements
    document.getElementById("output-analysis-text").textContent = blueprint.habit_analysis;
    document.getElementById("reclaimed-hours-val").textContent = blueprint.estimated_reclaimed_weekly_hours.toFixed(1);
    document.getElementById("reclaimed-money-val").textContent = `$${blueprint.estimated_reclaimed_weekly_money.toFixed(2)}`;

    // Milestones
    const milestoneContainer = document.getElementById("output-milestones");
    milestoneContainer.innerHTML = "";
    blueprint.milestones.forEach(m => {
        const div = document.createElement("div");
        div.className = "milestone-item";
        div.innerHTML = `<span aria-hidden="true">🏁</span> <span>${m}</span>`;
        milestoneContainer.appendChild(div);
    });

    // Daily Steps
    const microstepsContainer = document.getElementById("output-microsteps");
    microstepsContainer.innerHTML = "";
    STATE.dailySteps.forEach(step => {
        const li = document.createElement("li");
        li.textContent = step.text;
        microstepsContainer.appendChild(li);
    });

    // Display Output panel
    document.getElementById("onboard-output").classList.remove("hidden");
    
    // Smooth scroll down to output
    document.getElementById("onboard-output").scrollIntoView({ behavior: 'smooth' });
}

// ==========================================================================
// 4. Recovery Dashboard Controller & Logging
// ==========================================================================

function updateDashboardUI() {
    document.getElementById("dash-habit-name").textContent = STATE.habitType || "None";
    document.getElementById("dash-streak-days").textContent = STATE.streakCount.toString();
    document.getElementById("cumulative-hours").textContent = `${STATE.cumulativeHours.toFixed(1)} hours`;
    document.getElementById("cumulative-money").textContent = `$${STATE.cumulativeMoney.toFixed(2)}`;
    document.getElementById("dash-health-idx").textContent = STATE.healthIndex;

    // Draw Streak Ring completion based on milestones
    // 30 days is the baseline target for a strong habit shift
    const maxCircleStreak = 30;
    const progress = Math.min(STATE.streakCount / maxCircleStreak, 1.0);
    const circle = document.getElementById("streak-circle");
    const strokeDash = `${progress * 100}, 100`;
    circle.setAttribute("stroke-dasharray", strokeDash);

    // Populate Micro-steps check boxes
    const stepsForm = document.getElementById("microsteps-checklist");
    stepsForm.innerHTML = "";
    
    if (STATE.dailySteps.length === 0) {
        stepsForm.innerHTML = `<p class="card-body-text" style="font-style: italic;">Go through onboarding to list recovery daily steps.</p>`;
    } else {
        STATE.dailySteps.forEach((step, idx) => {
            const label = document.createElement("label");
            label.className = `checkbox-todo-label ${step.completed ? 'completed' : ''}`;
            
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = step.completed;
            checkbox.addEventListener("change", (e) => {
                STATE.dailySteps[idx].completed = e.target.checked;
                label.classList.toggle("completed", e.target.checked);
                saveStateToStorage();
                showGlobalAlert(`Step "${step.text}" completed!`, "success");
            });

            label.appendChild(checkbox);
            
            const span = document.createElement("span");
            span.textContent = step.text;
            label.appendChild(span);

            stepsForm.appendChild(label);
        });
    }
}

// Wire log success/slip triggers
document.getElementById("btn-log-success").addEventListener("click", () => {
    document.getElementById("log-type-is-slip").value = "false";
    document.getElementById("modal-log-title").textContent = "🛡️ Log Urge Resisted";
    document.getElementById("log-details-lbl").textContent = "Context details (What helped you resist the craving?)";
    document.getElementById("log-details").placeholder = "e.g., Bored in the evening, but drank water and went for a run instead.";
    openModal("modal-log");
});

document.getElementById("btn-log-slip").addEventListener("click", () => {
    document.getElementById("log-type-is-slip").value = "true";
    document.getElementById("modal-log-title").textContent = "⚠️ Log Habit Slip";
    document.getElementById("log-details-lbl").textContent = "Trigger context (What prompted the slip-up?)";
    document.getElementById("log-details").placeholder = "e.g., Felt highly stressed before a coding deadline and scrolled for 2 hours.";
    openModal("modal-log");
});

document.getElementById("btn-close-log-modal").addEventListener("click", () => closeModal("modal-log"));
document.getElementById("btn-close-nudge-modal").addEventListener("click", () => closeModal("modal-nudge"));
document.getElementById("btn-nudge-confirm").addEventListener("click", () => closeModal("modal-nudge"));

// Intensity slider indicator
document.getElementById("log-craving-intensity").addEventListener("input", (e) => {
    document.getElementById("log-craving-val").textContent = e.target.value;
});

// Submit Log Form
document.getElementById("form-log-activity").addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const isSlip = document.getElementById("log-type-is-slip").value === "true";
    const intensity = parseInt(document.getElementById("log-craving-intensity").value, 10);
    const details = document.getElementById("log-details").value.trim();
    const submitBtn = document.getElementById("btn-submit-log");
    const spinner = document.getElementById("log-spinner");

    submitBtn.disabled = true;
    spinner.classList.remove("hidden");

    const logPayload = {
        habit_type: STATE.habitType,
        is_slip: isSlip,
        details: details || "No details provided",
        streak_count: STATE.streakCount,
        craving_intensity: intensity
    };

    try {
        const queryParams = `cost_per=${STATE.costPer}&hours_per=${STATE.hoursPer}`;
        const res = await fetch(`/api/log-activity?${queryParams}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Gemini-Key": STATE.apiKey
            },
            body: JSON.stringify(logPayload)
        });

        if (!res.ok) {
            throw new Error("Server failed to commit log entry.");
        }

        const data = await res.json();
        
        // Close entry modal
        closeModal("modal-log");

        // Save entry in logs array
        STATE.logs.push({
            date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric'}),
            isSlip: isSlip,
            intensity: intensity
        });
        
        // Keep logs list to maximum 12 items for clean graphing
        if (STATE.logs.length > 12) STATE.logs.shift();

        // Update state from response
        STATE.streakCount = data.streak_count;
        STATE.cumulativeHours += data.hours_saved; // Accumulated values
        STATE.cumulativeMoney += data.money_saved; // Accumulated values
        STATE.healthIndex = data.health_index_change;

        saveStateToStorage();
        updateDashboardUI();

        // Render AI Coach Nudge modal
        document.getElementById("nudge-body").textContent = data.nudge_message;
        document.getElementById("nudge-health-text").textContent = data.health_index_change;
        document.getElementById("nudge-icon-display").textContent = isSlip ? "🍂" : "🌟";
        document.getElementById("modal-nudge-title").textContent = isSlip ? "Healing is Non-Linear" : "Strength Reinforced";
        
        openModal("modal-nudge");
        
        // Reset logging form fields
        document.getElementById("form-log-activity").reset();
        document.getElementById("log-craving-val").textContent = "5";

    } catch (error) {
        console.error(error);
        showGlobalAlert(`Log error: ${error.message}`, "danger");
    } finally {
        submitBtn.disabled = false;
        spinner.classList.add("hidden");
    }
});

// ==========================================================================
// 5. HTML5 Canvas Custom Recovery Line Chart
// ==========================================================================

function drawCravingChart() {
    const canvas = document.getElementById("craving-chart");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // If no logs, draw placeholder guidelines
    if (STATE.logs.length === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
        ctx.font = "14px Outfit";
        ctx.textAlign = "center";
        ctx.fillText("No craving logs recorded yet. Log your successes or slips above to populate history.", width / 2, height / 2);
        return;
    }

    const padding = { top: 30, right: 30, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Draw Grid Lines (Craving scale 1 to 10)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding.top + (chartHeight * i / 5);
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        
        // Draw Y Axis Labels
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.font = "10px Inter";
        ctx.textAlign = "right";
        ctx.fillText((10 - i * 2).toString(), padding.left - 10, y + 3);
    }

    const totalPoints = STATE.logs.length;
    const xStep = totalPoints > 1 ? chartWidth / (totalPoints - 1) : chartWidth;

    // Build points coordinate lists
    const coordinates = STATE.logs.map((log, index) => {
        const x = padding.left + (index * xStep);
        // Map intensity 1-10 to Y position
        const y = padding.top + chartHeight - (chartHeight * (log.intensity - 1) / 9);
        return { x, y, isSlip: log.isSlip, intensity: log.intensity, date: log.date };
    });

    // Draw lines between points
    ctx.beginPath();
    ctx.strokeStyle = "rgba(0, 180, 216, 0.6)";
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    
    coordinates.forEach((pt, idx) => {
        if (idx === 0) {
            ctx.moveTo(pt.x, pt.y);
        } else {
            ctx.lineTo(pt.x, pt.y);
        }
    });
    ctx.stroke();

    // Fill area below chart line with gradient
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, "rgba(0, 180, 216, 0.25)");
    gradient.addColorStop(1, "rgba(0, 180, 216, 0.0)");
    
    ctx.beginPath();
    ctx.moveTo(coordinates[0].x, height - padding.bottom);
    coordinates.forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(coordinates[coordinates.length - 1].x, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw Point Nodes (Green for successes, Red for slips)
    coordinates.forEach(pt => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
        
        // Colors from CSS variables
        ctx.fillStyle = pt.isSlip ? "hsl(355, 75%, 55%)" : "hsl(145, 65%, 42%)";
        ctx.strokeStyle = "#121626";
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        // Draw point intensity values above circle
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.font = "9px Outfit";
        ctx.textAlign = "center";
        ctx.fillText(pt.intensity.toString(), pt.x, pt.y - 10);
        
        // Draw date text on X Axis
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.font = "10px Inter";
        ctx.textAlign = "center";
        ctx.fillText(pt.date, pt.x, height - 15);
    });
}

// ==========================================================================
// 6. CBT Therapeutic Chat Session
// ==========================================================================

const chatForm = document.getElementById("chat-input-form");
const chatMsgInput = document.getElementById("chat-message-input");
const messagesArea = document.getElementById("chat-messages");

chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = chatMsgInput.value.trim();
    if (!text) return;

    // 1. Add user bubble
    appendMessageBubble("user", text);
    chatMsgInput.value = "";
    
    // Save to history
    STATE.chatHistory.push({ sender: "user", text: text });
    if (STATE.chatHistory.length > 25) STATE.chatHistory.shift();

    // 2. Add typing indicator bubble
    const typingBubble = appendTypingIndicator();

    try {
        const payload = {
            habit_type: STATE.habitType,
            chat_history: STATE.chatHistory.slice(0, -1), // Send history context
            new_message: text
        };

        const res = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Gemini-Key": STATE.apiKey
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            throw new Error("CBT coach response failed.");
        }

        const data = await res.json();
        
        // Remove typing indicator bubble
        typingBubble.remove();

        // Append AI reply
        appendMessageBubble("ai", data.reply);
        
        // Save reply to history
        STATE.chatHistory.push({ sender: "ai", text: data.reply });
        saveStateToStorage();

        // Render Cognitive Distortion alert if identified
        const alertBanner = document.getElementById("distortion-alert");
        if (data.cognitive_distortion) {
            document.getElementById("distortion-title").textContent = `Cognitive Distortion Found: ${data.cognitive_distortion}`;
            document.getElementById("distortion-explanation").textContent = "Our clinical reframing algorithm detected irrational or negative speech structures.";
            document.getElementById("distortion-reframed").textContent = data.reframed_thought || "Try looking at this situation with kindness and objectivity.";
            alertBanner.classList.remove("hidden");
        } else {
            alertBanner.classList.add("hidden");
        }

        // Render Micro Action suggestions
        const strip = document.getElementById("micro-action-strip");
        if (data.micro_action) {
            document.getElementById("strip-action-val").textContent = data.micro_action;
            strip.classList.remove("hidden");
        } else {
            strip.classList.add("hidden");
        }

    } catch (error) {
        console.error(error);
        typingBubble.remove();
        appendMessageBubble("ai", `I'm sorry, I ran into a configuration conflict trying to connect to the mental reframing module. Remember: cravings are temporary neural waves. Let's practice deep centering while I restore connection.`);
    }
});

function appendMessageBubble(sender, text) {
    const div = document.createElement("div");
    div.className = `msg-bubble ${sender} animate-fade-in`;
    div.textContent = text;
    messagesArea.appendChild(div);
    
    // Auto Scroll messages area to bottom
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

function appendTypingIndicator() {
    const div = document.createElement("div");
    div.className = "msg-bubble ai animate-fade-in";
    div.innerHTML = `<span style="font-style: italic; color: var(--text-muted);">CBT Coach is evaluating thoughts...</span>`;
    messagesArea.appendChild(div);
    messagesArea.scrollTop = messagesArea.scrollHeight;
    return div;
}

// Wire cognitive distortion alert close
document.getElementById("btn-close-distortion-alert").addEventListener("click", () => {
    document.getElementById("distortion-alert").classList.add("hidden");
});

// Wire micro action completion strip
document.getElementById("btn-chat-execute-action").addEventListener("click", () => {
    const actionVal = document.getElementById("strip-action-val").textContent;
    document.getElementById("micro-action-strip").classList.add("hidden");
    showGlobalAlert(`Awesome job executing distraction task: "${actionVal}"`, "success");
    
    // Create a positive success log entry
    STATE.logs.push({
        date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric'}),
        isSlip: false,
        intensity: 3
    });
    STATE.streakCount += 1;
    STATE.cumulativeHours += STATE.hoursPer;
    STATE.cumulativeMoney += STATE.costPer;
    saveStateToStorage();
    updateDashboardUI();
});

// ==========================================================================
// 7. Urge Surfing guided Breathing Center
// ==========================================================================

function initUrgeSurfingControls() {
    const triggerInput = document.getElementById("urge-trigger-ctx");
    const generateBtn = document.getElementById("btn-generate-surfing");

    generateBtn.addEventListener("click", async () => {
        const triggerCtx = triggerInput.value.trim() || "unknown stress trigger";
        
        generateBtn.disabled = true;
        generateBtn.textContent = "Tailoring...";

        const payload = {
            habit_type: STATE.habitType || "General Habit",
            trigger_context: triggerCtx,
            craving_intensity: 8 // Assumed peak craving trigger
        };

        try {
            const res = await fetch("/api/urge-surf", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Gemini-Key": STATE.apiKey
                },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Urge-surfing generation failed.");
            
            const data = await res.json();
            
            // Set dynamic steps UI
            document.getElementById("surf-technique-name").textContent = data.grounding_technique;
            document.getElementById("surf-affirmation-text").textContent = data.calming_affirmation;
            
            const stepsList = document.getElementById("surf-steps-list");
            stepsList.innerHTML = "";
            data.steps.forEach(step => {
                const li = document.createElement("li");
                li.textContent = step;
                stepsList.appendChild(li);
            });

            // Start timer from AI returned duration
            startUrgeSurfCountdown(data.duration_seconds || 120);
            showGlobalAlert("Cognitive Urge Surf plan customized for your current context!", "success");

        } catch (error) {
            console.error(error);
            showGlobalAlert("Failed to customize grounding steps. Reverting to somatic box breathing.", "danger");
        } finally {
            generateBtn.disabled = false;
            generateBtn.textContent = "Customize Steps";
        }
    });
}

function startBreathingGuide() {
    const ring = document.getElementById("breathing-circle");
    const text = document.getElementById("breathing-text-display");
    if (!ring || !text) return;
    
    // Stop any existing intervals
    stopBreathingGuide();
    
    let phase = 0; // 0: inhale, 1: hold, 2: exhale
    
    function runBreathingStep() {
        if (phase === 0) {
            ring.setAttribute("data-phase", "inhale");
            text.textContent = "Inhale";
            phase = 1;
            breathingCycleInterval = setTimeout(runBreathingStep, 4000); // 4 seconds inhale
        } else if (phase === 1) {
            ring.setAttribute("data-phase", "hold");
            text.textContent = "Hold";
            phase = 2;
            breathingCycleInterval = setTimeout(runBreathingStep, 4000); // 4 seconds hold
        } else {
            ring.setAttribute("data-phase", "exhale");
            text.textContent = "Exhale";
            phase = 0;
            breathingCycleInterval = setTimeout(runBreathingStep, 6000); // 6 seconds exhale
        }
    }
    
    // Initial run
    runBreathingStep();
    
    // Initial countdown setup
    startUrgeSurfCountdown(120);
}

function stopBreathingGuide() {
    if (breathingCycleInterval) {
        clearTimeout(breathingCycleInterval);
        breathingCycleInterval = null;
    }
    if (urgeSurfCountdownInterval) {
        clearInterval(urgeSurfCountdownInterval);
        urgeSurfCountdownInterval = null;
    }
}

function startUrgeSurfCountdown(seconds) {
    const timerDisplay = document.getElementById("surf-timer-display");
    if (urgeSurfCountdownInterval) clearInterval(urgeSurfCountdownInterval);
    
    let remaining = seconds;
    timerDisplay.textContent = `${remaining}s`;

    urgeSurfCountdownInterval = setInterval(() => {
        remaining -= 1;
        timerDisplay.textContent = `${remaining}s`;

        if (remaining <= 0) {
            clearInterval(urgeSurfCountdownInterval);
            timerDisplay.textContent = "0s";
            showGlobalAlert("🌊 Wave Surfed! You successfully rode out the craving surge. Well done!", "success");
            
            // Auto log a successful resistance
            STATE.logs.push({
                date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric'}),
                isSlip: false,
                intensity: 6
            });
            STATE.streakCount += 1;
            STATE.cumulativeHours += STATE.hoursPer;
            STATE.cumulativeMoney += STATE.costPer;
            saveStateToStorage();
            updateDashboardUI();
        }
    }, 1000);
}
