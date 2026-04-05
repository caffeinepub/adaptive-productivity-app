import { useEffect, useState } from "react";
import { Timer } from "./Timer";

const ACTIVITIES = [
  "Stretch your body",
  "Take a walk",
  "Drink water",
  "Breathing exercise",
  "Clean your desk",
  "Look outside the window",
  "Do some pushups",
  "Meditate quietly",
];

interface BreakScreenProps {
  totalSeconds: number;
  secondsLeft: number;
  breakStartTime?: number;
  expectedBreakMinutes?: number;
  onBreakOverrun?: (overrunMinutes: number) => void;
}

export function BreakScreen({
  totalSeconds,
  secondsLeft,
  breakStartTime,
  expectedBreakMinutes,
  onBreakOverrun,
}: BreakScreenProps) {
  const [activity] = useState(
    () => ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)],
  );
  const [overrunWarning, setOverrunWarning] = useState(0);

  // Track break overrun in real time
  useEffect(() => {
    if (!breakStartTime || !expectedBreakMinutes) return;
    const interval = setInterval(() => {
      const elapsed = (Date.now() - breakStartTime) / 1000 / 60;
      const overrun = Math.max(0, elapsed - expectedBreakMinutes);
      setOverrunWarning(overrun);
      if (overrun > 0 && onBreakOverrun) {
        onBreakOverrun(overrun);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [breakStartTime, expectedBreakMinutes, onBreakOverrun]);

  return (
    <div
      data-ocid="break.panel"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ backgroundColor: "#0b0d0f" }}
    >
      {/* Background gradient */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 30%, #14b8a6 0%, transparent 60%)",
        }}
      />

      <div className="relative flex flex-col items-center gap-8 px-6 w-full max-w-lg text-center">
        {/* Header */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-3xl font-semibold" style={{ color: "#e8edf2" }}>
            Break Time
          </span>
          <span className="text-sm" style={{ color: "#9aa6b2" }}>
            You earned it. Take a real break.
          </span>
        </div>

        {/* Timer */}
        <Timer
          totalSeconds={totalSeconds}
          secondsLeft={secondsLeft}
          size={220}
          strokeWidth={12}
          label="remaining"
        />

        {/* Break overrun warning */}
        {overrunWarning > 1 && (
          <div
            className="w-full px-4 py-3 rounded-xl border"
            style={{
              backgroundColor: "rgba(234,179,8,0.08)",
              borderColor: "rgba(234,179,8,0.3)",
            }}
          >
            <p className="text-sm font-medium" style={{ color: "#eab308" }}>
              Break running over by {Math.round(overrunWarning)}m
            </p>
          </div>
        )}

        {/* Activity suggestion */}
        <div
          className="w-full px-6 py-5 rounded-xl border"
          style={{ backgroundColor: "#171b20", borderColor: "#2a3138" }}
        >
          <div
            className="text-xs font-semibold uppercase tracking-widest mb-2"
            style={{ color: "#6c7680" }}
          >
            Suggested activity
          </div>
          <div className="text-xl font-semibold" style={{ color: "#e8edf2" }}>
            {activity}
          </div>
        </div>

        {/* Reminder */}
        <div className="flex flex-col items-center gap-1">
          <p className="text-base font-semibold" style={{ color: "#4FB6E8" }}>
            Avoid screens during breaks.
          </p>
          <p className="text-sm" style={{ color: "#6c7680" }}>
            Step away from your device.
          </p>
        </div>
      </div>
    </div>
  );
}
