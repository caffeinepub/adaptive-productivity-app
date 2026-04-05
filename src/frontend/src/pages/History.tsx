import { Download, FileText, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ENERGY_BADGE_CLASSES,
  ENERGY_COLORS,
  ENERGY_CONFIG,
} from "../services/energyConfig";
import { type Session, storageService } from "../services/storage";

interface HistoryProps {
  sessions: Session[];
  onClear: () => void;
}

function formatSessionDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })} · ${date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })}`;
}

const CLASSIFICATION_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  deep_focus: {
    label: "Deep Focus",
    className: "bg-green-500/20 text-green-400 border-green-500/30",
  },
  normal_focus: {
    label: "Normal",
    className: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  },
  distracted: {
    label: "Distracted",
    className: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  },
  aborted: {
    label: "Aborted",
    className: "bg-red-500/20 text-red-400 border-red-500/30",
  },
};

export function History({ sessions, onClear }: HistoryProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  // Filter state
  const [filterDate, setFilterDate] = useState("");
  const [filterEnergy, setFilterEnergy] = useState<string>("all");
  const [filterClassification, setFilterClassification] =
    useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filtered = useMemo(() => {
    let list = [...sessions].reverse();

    if (filterDate) {
      list = list.filter((s) => {
        const d = new Date(s.sessionStartTime ?? s.timestamp);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return dateStr === filterDate;
      });
    }
    if (filterEnergy !== "all") {
      list = list.filter((s) => s.energyLevel === Number(filterEnergy));
    }
    if (filterClassification !== "all") {
      list = list.filter(
        (s) =>
          (s.sessionClassification ?? "normal_focus") === filterClassification,
      );
    }
    if (filterStatus !== "all") {
      if (filterStatus === "completed") list = list.filter((s) => s.completed);
      if (filterStatus === "aborted")
        list = list.filter((s) => s.sessionAborted);
    }

    return list;
  }, [sessions, filterDate, filterEnergy, filterClassification, filterStatus]);

  const handleConfirmClear = () => {
    storageService.clearSessions();
    onClear();
    setConfirmClear(false);
  };

  const inputStyle = {
    backgroundColor: "#111417",
    border: "1px solid #2a3138",
    color: "#9aa6b2",
    borderRadius: "0.5rem",
    padding: "0.375rem 0.625rem",
    fontSize: "0.75rem",
    outline: "none",
    fontFamily: "inherit",
  };

  return (
    <div className="space-y-6" data-ocid="history.page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold" style={{ color: "#e8edf2" }}>
          Session History
        </h1>
        <p className="mt-1 text-base" style={{ color: "#9aa6b2" }}>
          All your recorded focus sessions.
        </p>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Export buttons */}
        <button
          type="button"
          data-ocid="history.export_json.button"
          onClick={() => storageService.exportAsJSON()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
          style={{
            backgroundColor: "#1a1f25",
            border: "1px solid #2a3138",
            color: "#9aa6b2",
          }}
        >
          <FileText size={14} />
          Export JSON
        </button>
        <button
          type="button"
          data-ocid="history.export_csv.button"
          onClick={() => storageService.exportAsCSV()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
          style={{
            backgroundColor: "#1a1f25",
            border: "1px solid #2a3138",
            color: "#9aa6b2",
          }}
        >
          <Download size={14} />
          Export CSV
        </button>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Clear All */}
        {!confirmClear ? (
          <button
            type="button"
            data-ocid="history.clear.button"
            onClick={() => setConfirmClear(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
            style={{
              backgroundColor: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.25)",
              color: "#ef4444",
            }}
          >
            <Trash2 size={14} />
            Clear All
          </button>
        ) : (
          <div
            className="flex items-center gap-3 px-4 py-2 rounded-xl"
            style={{
              backgroundColor: "#111417",
              border: "1px solid rgba(239,68,68,0.3)",
            }}
            data-ocid="history.clear.dialog"
          >
            <span className="text-xs" style={{ color: "#9aa6b2" }}>
              Are you sure? This cannot be undone.
            </span>
            <button
              type="button"
              data-ocid="history.clear.confirm_button"
              onClick={handleConfirmClear}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 hover:brightness-110"
              style={{
                backgroundColor: "rgba(239,68,68,0.15)",
                border: "1px solid rgba(239,68,68,0.3)",
                color: "#ef4444",
              }}
            >
              Confirm
            </button>
            <button
              type="button"
              data-ocid="history.clear.cancel_button"
              onClick={() => setConfirmClear(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 hover:brightness-110"
              style={{
                backgroundColor: "#1a1f25",
                border: "1px solid #2a3138",
                color: "#9aa6b2",
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Filter bar */}
      <div
        className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl"
        style={{ backgroundColor: "#111417", border: "1px solid #2a3138" }}
        data-ocid="history.filter.panel"
      >
        <span className="text-xs font-semibold" style={{ color: "#6c7680" }}>
          Filters:
        </span>

        {/* Date filter */}
        <input
          type="date"
          data-ocid="history.date.input"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          style={inputStyle}
        />

        {/* Energy filter */}
        <select
          data-ocid="history.energy.select"
          value={filterEnergy}
          onChange={(e) => setFilterEnergy(e.target.value)}
          style={inputStyle}
        >
          <option value="all">Energy: All</option>
          {[1, 2, 3, 4, 5].map((level) => (
            <option key={level} value={level}>
              Energy {level}
            </option>
          ))}
        </select>

        {/* Classification filter */}
        <select
          data-ocid="history.classification.select"
          value={filterClassification}
          onChange={(e) => setFilterClassification(e.target.value)}
          style={inputStyle}
        >
          <option value="all">Classification: All</option>
          <option value="deep_focus">Deep Focus</option>
          <option value="normal_focus">Normal Focus</option>
          <option value="distracted">Distracted</option>
          <option value="aborted">Aborted</option>
        </select>

        {/* Status filter */}
        <select
          data-ocid="history.status.select"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={inputStyle}
        >
          <option value="all">Status: All</option>
          <option value="completed">Completed</option>
          <option value="aborted">Aborted</option>
        </select>

        {/* Clear filters */}
        {(filterDate ||
          filterEnergy !== "all" ||
          filterClassification !== "all" ||
          filterStatus !== "all") && (
          <button
            type="button"
            onClick={() => {
              setFilterDate("");
              setFilterEnergy("all");
              setFilterClassification("all");
              setFilterStatus("all");
            }}
            className="text-xs hover:underline"
            style={{ color: "#4FB6E8" }}
          >
            Clear filters
          </button>
        )}

        <span className="ml-auto text-xs" style={{ color: "#6c7680" }}>
          {filtered.length} session{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Session list */}
      {filtered.length === 0 ? (
        <div
          data-ocid="history.empty_state"
          className="rounded-xl p-12 flex flex-col items-center gap-4 text-center"
          style={{
            backgroundColor: "#111417",
            border: "1px solid #2a3138",
          }}
        >
          <div className="text-5xl">🌱</div>
          <div>
            <p className="text-base font-medium" style={{ color: "#9aa6b2" }}>
              {sessions.length === 0
                ? "No sessions yet"
                : "No sessions match filters"}
            </p>
            <p className="mt-1 text-sm" style={{ color: "#6c7680" }}>
              {sessions.length === 0
                ? "Complete your first focus session to see history here."
                : "Try adjusting your filters."}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2" data-ocid="history.list">
          {filtered.map((session, index) => (
            <HistoryRow key={session.id} session={session} index={index + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

interface HistoryRowProps {
  session: Session;
  index: number;
}

function HistoryRow({ session, index }: HistoryRowProps) {
  const config =
    ENERGY_CONFIG[session.energyLevel as keyof typeof ENERGY_CONFIG];
  const badgeClass = ENERGY_BADGE_CLASSES[session.energyLevel];
  const energyColor = ENERGY_COLORS[session.energyLevel];
  const classStyle = session.sessionClassification
    ? CLASSIFICATION_STYLES[session.sessionClassification]
    : null;

  return (
    <div
      data-ocid={`history.item.${index}`}
      className="rounded-xl px-4 py-3.5 flex flex-wrap items-start gap-3"
      style={{
        backgroundColor: "#111417",
        border: "1px solid #2a3138",
      }}
    >
      {/* Date + Time */}
      <div className="flex-shrink-0 w-48">
        <span className="text-xs tabular-nums" style={{ color: "#6c7680" }}>
          {formatSessionDateTime(session.sessionStartTime ?? session.timestamp)}
        </span>
      </div>

      {/* Energy */}
      <div className="flex flex-col gap-0.5 min-w-[80px]">
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-medium border w-fit ${badgeClass}`}
        >
          {config?.label ?? `Energy ${session.energyLevel}`}
        </span>
        {session.energyNote && (
          <span className="text-xs italic mt-0.5" style={{ color: "#6c7680" }}>
            {session.energyNote}
          </span>
        )}
      </div>

      {/* Duration */}
      <div className="flex items-center gap-1.5">
        <span
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: energyColor }}
        />
        <span className="text-xs" style={{ color: "#9aa6b2" }}>
          {session.actualWorkDuration}m actual / {session.plannedWorkDuration}m
          planned
        </span>
      </div>

      {/* Status */}
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
          session.completed
            ? "bg-green-500/20 text-green-400 border-green-500/30"
            : session.sessionAborted
              ? "bg-red-500/20 text-red-400 border-red-500/30"
              : "bg-gray-500/20 text-gray-400 border-gray-500/30"
        }`}
      >
        {session.completed
          ? "Completed"
          : session.sessionAborted
            ? "Aborted"
            : "Stopped"}
      </span>

      {/* Session Classification badge */}
      {classStyle && (
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-medium border ${classStyle.className}`}
        >
          {classStyle.label}
        </span>
      )}

      {/* Distractions + Tab switches */}
      <div className="ml-auto flex items-center gap-3">
        {session.distractionCount > 0 && (
          <span className="text-xs" style={{ color: "#6c7680" }}>
            {session.distractionCount} distraction
            {session.distractionCount !== 1 ? "s" : ""}
          </span>
        )}
        {(session.tabSwitchEvents ?? 0) > 0 && (
          <span className="text-xs" style={{ color: "#f97316" }}>
            {session.tabSwitchEvents} tab switch
            {session.tabSwitchEvents !== 1 ? "es" : ""}
          </span>
        )}
        {(session.breakOverrunMinutes ?? 0) > 0 && (
          <span className="text-xs" style={{ color: "#eab308" }}>
            +{session.breakOverrunMinutes}m break overrun
          </span>
        )}
      </div>
    </div>
  );
}
