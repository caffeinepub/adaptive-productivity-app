import { useState } from "react";
import { ENERGY_CONFIG } from "../services/energyConfig";
import { Timer } from "./Timer";

interface FocusScreenProps {
  energyLevel: number;
  totalSeconds: number;
  secondsLeft: number;
  distractionCount: number;
  tabSwitchEvents: number;
  onAddDistraction: () => void;
  onStop: () => void;
  onAbort: () => void;
}

export function FocusScreen({
  energyLevel,
  totalSeconds,
  secondsLeft,
  distractionCount,
  tabSwitchEvents,
  onAddDistraction,
  onAbort,
}: FocusScreenProps) {
  const [showAbortConfirm, setShowAbortConfirm] = useState(false);
  const config = ENERGY_CONFIG[energyLevel as keyof typeof ENERGY_CONFIG];

  // Progress ring
  const progress = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0;
  const RING_SIZE = 320;
  const STROKE = 6;
  const RADIUS = (RING_SIZE - STROKE * 2) / 2;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div
      data-ocid="focus.panel"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ backgroundColor: "#0b0d0f" }}
    >
      {/* Background subtle pattern */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 50%, #4FB6E8 0%, transparent 60%)",
        }}
      />

      <div className="relative flex flex-col items-center gap-8 px-6 w-full max-w-lg">
        {/* Header */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{
                backgroundColor: "#4FB6E8",
                boxShadow: "0 0 8px #4FB6E8",
              }}
            />
            <span
              className="text-sm font-semibold tracking-widest uppercase"
              style={{ color: "#4FB6E8" }}
            >
              Focus Session
            </span>
          </div>
          <span
            className="px-3 py-1 rounded-full text-xs font-medium border"
            style={{
              backgroundColor: "#1a1f25",
              borderColor: "#2a3138",
              color: "#9aa6b2",
            }}
          >
            Energy: {config.label}
          </span>
        </div>

        {/* Progress ring + Timer */}
        <div
          className="relative flex items-center justify-center"
          style={{ width: RING_SIZE, height: RING_SIZE }}
        >
          {/* SVG Progress Ring — decorative */}
          <svg
            aria-hidden="true"
            width={RING_SIZE}
            height={RING_SIZE}
            className="absolute inset-0"
            style={{ transform: "rotate(-90deg)" }}
          >
            {/* Background ring */}
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="#1a2028"
              strokeWidth={STROKE}
            />
            {/* Progress ring */}
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="#4FB6E8"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.5s ease" }}
            />
          </svg>
          {/* Timer centered inside ring */}
          <div className="relative z-10">
            <Timer
              totalSeconds={totalSeconds}
              secondsLeft={secondsLeft}
              size={280}
              strokeWidth={0}
              label={`${Math.round(totalSeconds / 60)} min session`}
            />
          </div>
        </div>

        {/* Distraction + tab switch counters */}
        <div
          className="flex items-center gap-6 px-6 py-4 rounded-xl border"
          style={{ backgroundColor: "#171b20", borderColor: "#2a3138" }}
        >
          <div className="text-center">
            <div
              className="text-2xl font-semibold"
              style={{ color: "#e8edf2" }}
            >
              {distractionCount}
            </div>
            <div className="text-xs" style={{ color: "#9aa6b2" }}>
              distractions
            </div>
          </div>
          <button
            type="button"
            data-ocid="focus.distraction.button"
            onClick={onAddDistraction}
            className="px-4 py-2 rounded-lg border text-sm font-medium transition-all hover:border-[#4FB6E8]/50 hover:text-[#e8edf2] active:scale-95"
            style={{
              backgroundColor: "#1a1f25",
              borderColor: "#2a3138",
              color: "#9aa6b2",
            }}
          >
            + Distraction
          </button>
          {tabSwitchEvents > 0 && (
            <div className="text-center">
              <div
                className="text-lg font-semibold"
                style={{ color: "#f97316" }}
              >
                {tabSwitchEvents}
              </div>
              <div className="text-xs" style={{ color: "#9aa6b2" }}>
                tab switches
              </div>
            </div>
          )}
        </div>

        {/* Stop / Abort section */}
        {!showAbortConfirm ? (
          <button
            type="button"
            data-ocid="focus.stop.button"
            onClick={() => setShowAbortConfirm(true)}
            className="px-8 py-3 rounded-xl text-sm font-medium border transition-all hover:bg-red-500/10 hover:border-red-500/50 hover:text-red-400 active:scale-95"
            style={{
              backgroundColor: "#1a1f25",
              borderColor: "#2a3138",
              color: "#9aa6b2",
            }}
          >
            End Session Early
          </button>
        ) : (
          <div
            data-ocid="focus.abort.dialog"
            className="w-full rounded-xl border p-5 flex flex-col items-center gap-4 text-center"
            style={{
              backgroundColor: "#171b20",
              borderColor: "rgba(239,68,68,0.3)",
            }}
          >
            <p className="text-sm font-medium" style={{ color: "#e8edf2" }}>
              Ending this session early will be recorded as an aborted focus
              attempt.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-ocid="focus.continue.button"
                onClick={() => setShowAbortConfirm(false)}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 active:scale-95"
                style={{
                  backgroundColor: "#4FB6E8",
                  color: "#0b0d0f",
                }}
              >
                Continue Session
              </button>
              <button
                type="button"
                data-ocid="focus.abort.button"
                onClick={() => {
                  setShowAbortConfirm(false);
                  onAbort();
                }}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold border transition-all hover:bg-red-500/10 hover:border-red-500/40 hover:text-red-400 active:scale-95"
                style={{
                  backgroundColor: "rgba(239,68,68,0.08)",
                  borderColor: "rgba(239,68,68,0.3)",
                  color: "#ef4444",
                }}
              >
                Abort Session
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
