import { useMemo, useState } from "react";
import { EnergySelector } from "../components/EnergySelector";
import { SessionHistory } from "../components/SessionHistory";
import { StatsCard } from "../components/StatsCard";
import { Timer } from "../components/Timer";
import type { SessionPhase } from "../hooks/useSession";
import { ENERGY_CONFIG } from "../services/energyConfig";
import type { Session } from "../services/storage";

interface DashboardProps {
  sessions: Session[];
  phase: SessionPhase;
  energyLevel: number;
  onEnergyChange: (level: number) => void;
  onStartSession: () => void;
  energyNote: string;
  onEnergyNoteChange: (note: string) => void;
  focusSecondsLeft?: number;
  focusTotalSeconds?: number;
  breakSecondsLeft?: number;
  breakTotalSeconds?: number;
  abortCount: number;
  currentDistractionCount: number;
}

const RECOVERY_SUGGESTIONS = [
  "Rest and recharge",
  "Light stretching",
  "Take a nap if needed",
  "Listen to calm music",
  "Avoid work today",
];

function getRecommendation(
  sessions: Session[],
  energyLevel: number,
): { text: string; recommended: number | null } {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = sessions.filter((s) => s.timestamp >= sevenDaysAgo);

  if (recent.length < 3) {
    return {
      text: "Build a habit: try 3 sessions this week to unlock recommendations.",
      recommended: null,
    };
  }

  const aborted = recent.filter((s) => s.sessionAborted).length;
  const abortRate = aborted / recent.length;
  const avgWork =
    recent.reduce((sum, s) => sum + s.actualWorkDuration, 0) / recent.length;
  const avgDistractions =
    recent.reduce((sum, s) => sum + s.distractionCount, 0) / recent.length;
  const avgEnergy =
    recent.reduce((sum, s) => sum + s.energyLevel, 0) / recent.length;
  const avgTabSwitches =
    recent.reduce((sum, s) => sum + (s.tabSwitchEvents ?? 0), 0) /
    recent.length;

  if (abortRate > 0.5 && avgWork < 40) {
    return {
      text: "Your recent sessions show high abort rate. Short sessions recommended.",
      recommended: 25,
    };
  }
  if (avgDistractions > 3 && avgEnergy <= 3) {
    return {
      text: "High distractions at low energy detected. Try a shorter, lighter session.",
      recommended: 25,
    };
  }
  if (avgWork > 60 && avgTabSwitches > 3) {
    return {
      text: "Long sessions are leading to more tab switching. Try a shorter session.",
      recommended: 45,
    };
  }

  const config = ENERGY_CONFIG[energyLevel as keyof typeof ENERGY_CONFIG];
  return {
    text: `Based on your energy level, a ${config.workMinutes}-minute session is recommended.`,
    recommended: config.workMinutes,
  };
}

export function Dashboard({
  sessions,
  phase,
  energyLevel,
  onEnergyChange,
  onStartSession,
  energyNote,
  onEnergyNoteChange,
  focusSecondsLeft,
  focusTotalSeconds,
  breakSecondsLeft,
  breakTotalSeconds,
  abortCount,
  currentDistractionCount,
}: DashboardProps) {
  const [_expanded] = useState(false);

  const today = new Date().toDateString();
  const todaySessions = sessions.filter(
    (s) => new Date(s.timestamp).toDateString() === today,
  );
  const totalFocusToday = todaySessions.reduce(
    (sum, s) => sum + s.actualWorkDuration,
    0,
  );
  const completedToday = todaySessions.filter((s) => s.completed).length;

  const config = ENERGY_CONFIG[energyLevel as keyof typeof ENERGY_CONFIG];
  const isRecovery = config?.recovery;

  const recommendation = useMemo(
    () => getRecommendation(sessions, energyLevel),
    [sessions, energyLevel],
  );

  return (
    <div className="space-y-6" data-ocid="dashboard.page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold" style={{ color: "#e8edf2" }}>
          Welcome back!
        </h1>
        <p className="mt-1 text-base" style={{ color: "#9aa6b2" }}>
          Today's flow starts here.
        </p>
      </div>

      {/* Real-Time Status Panel */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatsCard
          label="Focus Today"
          value={`${totalFocusToday}m`}
          sublabel="minutes"
        />
        <StatsCard
          label="Completed"
          value={`${completedToday}/${todaySessions.length}`}
          sublabel="sessions"
        />
        <StatsCard
          label="Aborts Today"
          value={`${abortCount}`}
          sublabel="sessions"
        />
        <StatsCard
          label={phase === "focusing" ? "Live Distractions" : "Distractions"}
          value={`${currentDistractionCount}`}
          sublabel={phase === "focusing" ? "this session" : "last session"}
          accent={phase === "focusing" && currentDistractionCount > 0}
        />
      </div>

      {/* 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left column */}
        <div className="space-y-4">
          {/* Energy Selector */}
          <div className="card-surface p-5">
            <h2
              className="text-sm font-semibold mb-4"
              style={{ color: "#e8edf2" }}
            >
              How's your energy?
            </h2>
            <EnergySelector value={energyLevel} onChange={onEnergyChange} />

            {config && !isRecovery && (
              <p className="mt-3 text-xs" style={{ color: "#6c7680" }}>
                {config.workMinutes}min work · {config.breakMinutes}min break
              </p>
            )}

            {/* Optional energy note */}
            <textarea
              data-ocid="dashboard.energy_note.textarea"
              placeholder="Optional: why this energy level? (e.g. slept poorly)"
              value={energyNote}
              onChange={(e) => onEnergyNoteChange(e.target.value)}
              rows={2}
              style={{
                marginTop: "0.75rem",
                width: "100%",
                backgroundColor: "#111417",
                border: "1px solid #2a3138",
                borderRadius: "0.5rem",
                color: "#9aa6b2",
                fontSize: "0.75rem",
                lineHeight: "1.5",
                padding: "0.5rem 0.75rem",
                resize: "vertical",
                outline: "none",
                fontFamily: "inherit",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "rgba(79,182,232,0.4)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "#2a3138";
              }}
            />
          </div>

          {/* Adaptive Recommendation Card */}
          {phase === "idle" && !isRecovery && (
            <div
              data-ocid="dashboard.recommendation.card"
              className="rounded-xl border px-4 py-4"
              style={{
                backgroundColor: "rgba(79,182,232,0.05)",
                borderColor: "rgba(79,182,232,0.2)",
              }}
            >
              <div className="flex items-start gap-3">
                <span className="text-lg mt-0.5">💡</span>
                <div>
                  <p
                    className="text-xs font-semibold mb-1"
                    style={{ color: "#4FB6E8" }}
                  >
                    Adaptive Recommendation
                  </p>
                  <p className="text-sm" style={{ color: "#9aa6b2" }}>
                    {recommendation.text}
                  </p>
                  {recommendation.recommended && (
                    <p
                      className="text-xs mt-1 font-medium"
                      style={{ color: "#4FB6E8" }}
                    >
                      Suggested: {recommendation.recommended} min session
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CTA or Recovery */}
          {isRecovery ? (
            <div className="card-surface p-5">
              <h3
                className="text-sm font-semibold mb-3"
                style={{ color: "#e8edf2" }}
              >
                Recovery Mode
              </h3>
              <ul className="space-y-2">
                {RECOVERY_SUGGESTIONS.map((s) => (
                  <li
                    key={s}
                    className="flex items-center gap-2 text-sm"
                    style={{ color: "#9aa6b2" }}
                  >
                    <span style={{ color: "#4FB6E8" }}>·</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ) : phase === "idle" ? (
            <button
              type="button"
              data-ocid="dashboard.start.button"
              onClick={onStartSession}
              disabled={phase !== "idle"}
              className="w-full py-4 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98] hover:brightness-110"
              style={{
                backgroundColor: "#4FB6E8",
                color: "#0b0d0f",
                boxShadow: "0 0 16px rgba(79,182,232,0.35)",
              }}
            >
              Start Focus Session
            </button>
          ) : (
            <div
              className="card-surface p-4 flex items-center gap-3"
              style={{ borderColor: "rgba(79,182,232,0.3)" }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full animate-pulse flex-shrink-0"
                style={{ backgroundColor: "#4FB6E8" }}
              />
              <span className="text-sm" style={{ color: "#9aa6b2" }}>
                {phase === "focusing"
                  ? "Session in progress…"
                  : "Break in progress…"}
              </span>
            </div>
          )}
        </div>

        {/* Right column — Session status / Timer preview */}
        <div className="card-surface p-5 flex flex-col items-center justify-center min-h-[280px]">
          {phase === "idle" && (
            <div className="flex flex-col items-center gap-4 text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor: "#1a1f25",
                  border: "1px solid #2a3138",
                }}
              >
                <span className="text-3xl">⚡</span>
              </div>
              <div>
                <p
                  className="text-base font-medium"
                  style={{ color: "#e8edf2" }}
                >
                  No active session
                </p>
                <p className="mt-1 text-sm" style={{ color: "#6c7680" }}>
                  Select your energy level and start a focus session.
                </p>
              </div>
            </div>
          )}

          {phase === "focusing" &&
            focusTotalSeconds !== undefined &&
            focusSecondsLeft !== undefined && (
              <div className="flex flex-col items-center gap-3">
                <span
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: "#4FB6E8" }}
                >
                  Focusing
                </span>
                <Timer
                  totalSeconds={focusTotalSeconds}
                  secondsLeft={focusSecondsLeft}
                  size={180}
                  strokeWidth={10}
                />
              </div>
            )}

          {phase === "breaking" &&
            breakTotalSeconds !== undefined &&
            breakSecondsLeft !== undefined && (
              <div className="flex flex-col items-center gap-3">
                <span
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: "#14b8a6" }}
                >
                  Break Time
                </span>
                <Timer
                  totalSeconds={breakTotalSeconds}
                  secondsLeft={breakSecondsLeft}
                  size={180}
                  strokeWidth={10}
                />
              </div>
            )}
        </div>
      </div>

      {/* Recent sessions */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold" style={{ color: "#e8edf2" }}>
          Recent Activity
        </h2>
        <SessionHistory sessions={sessions} limit={5} />
      </div>
    </div>
  );
}
