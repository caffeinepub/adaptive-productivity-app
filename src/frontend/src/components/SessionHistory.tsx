import { ENERGY_BADGE_CLASSES, ENERGY_CONFIG } from "../services/energyConfig";
import type { Session } from "../services/storage";

interface SessionHistoryProps {
  sessions: Session[];
  limit?: number;
}

function formatSessionTime(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (isToday) return time;
  return `${date.toLocaleDateString([], { month: "short", day: "numeric" })} ${time}`;
}

export function SessionHistory({ sessions, limit }: SessionHistoryProps) {
  const displayed = limit
    ? sessions.slice(-limit).reverse()
    : [...sessions].reverse();

  if (displayed.length === 0) {
    return (
      <div
        data-ocid="history.empty_state"
        className="card-surface p-8 flex flex-col items-center gap-3 text-center"
      >
        <div className="text-4xl">🌱</div>
        <p className="text-sm font-medium" style={{ color: "#9aa6b2" }}>
          No sessions yet
        </p>
        <p className="text-xs" style={{ color: "#6c7680" }}>
          Complete your first focus session to see history here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2" data-ocid="history.list">
      {displayed.map((session, index) => {
        const config =
          ENERGY_CONFIG[session.energyLevel as keyof typeof ENERGY_CONFIG];
        const badgeClass = ENERGY_BADGE_CLASSES[session.energyLevel];

        return (
          <div
            key={session.id}
            data-ocid={`history.item.${index + 1}`}
            className="card-surface px-4 py-3 flex flex-wrap items-center gap-3"
          >
            {/* Time */}
            <span
              className="text-xs tabular-nums w-24"
              style={{ color: "#6c7680" }}
            >
              {formatSessionTime(session.timestamp)}
            </span>

            {/* Energy badge */}
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}
            >
              {config?.label ?? `Energy ${session.energyLevel}`}
            </span>

            {/* Duration */}
            <span className="text-xs" style={{ color: "#9aa6b2" }}>
              {session.actualWorkDuration}m actual /{" "}
              {session.plannedWorkDuration}m planned
            </span>

            {/* Completion */}
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
                session.completed
                  ? "bg-green-500/20 text-green-400 border-green-500/30"
                  : "bg-red-500/20 text-red-400 border-red-500/30"
              }`}
            >
              {session.completed ? "Completed" : "Stopped"}
            </span>

            {/* Distractions */}
            {session.distractionCount > 0 && (
              <span className="text-xs ml-auto" style={{ color: "#6c7680" }}>
                {session.distractionCount} distraction
                {session.distractionCount !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
