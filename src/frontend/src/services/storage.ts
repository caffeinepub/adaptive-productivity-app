export interface Session {
  id: string;
  timestamp: number; // ms since epoch
  energyLevel: number; // 1-5
  plannedWorkDuration: number; // minutes
  actualWorkDuration: number; // minutes
  breakDuration: number; // minutes
  completed: boolean;
  timeOfDay: "morning" | "afternoon" | "evening" | "night";
  distractionCount: number;
  energyNote?: string;
  sessionStartTime?: number; // ms epoch when work started
  sessionEndTime?: number; // ms epoch when work ended
  // NEW fields (optional for backward compatibility)
  tabSwitchEvents?: number;
  sessionAborted?: boolean;
  breakOverrunMinutes?: number;
  sessionClassification?:
    | "deep_focus"
    | "normal_focus"
    | "distracted"
    | "aborted";
  breakStartTime?: number;
  breakEndTime?: number;
  expectedBreakDuration?: number;
  actualBreakDuration?: number;
  possiblyIdle?: boolean;
}

export interface DDTrackerSession {
  session_start_time: string; // "HH:MM"
  session_end_time: string; // "HH:MM"
  energy_level: number;
  energy_note: string;
  work_minutes: number;
  break_minutes: number;
  distraction_count: number;
  session_completed: boolean;
  // NEW
  tab_switch_events: number;
  break_overrun_minutes: number;
  session_aborted: boolean;
  session_classification: string;
}

export interface DDTrackerExport {
  date: string; // "YYYY-MM-DD"
  sessions: DDTrackerSession[];
}

const LOCAL_STORAGE_KEY = "productivity_sessions";

function getTimeOfDay(timestamp: number): Session["timeOfDay"] {
  const hour = new Date(timestamp).getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export { getTimeOfDay };

export function classifySession(
  workMinutes: number,
  distractionCount: number,
  tabSwitchEvents: number,
  aborted: boolean,
): Session["sessionClassification"] {
  if (aborted) return "aborted";
  if (workMinutes >= 60 && distractionCount <= 2) return "deep_focus";
  if (distractionCount > 5 || tabSwitchEvents > 5) return "distracted";
  if (workMinutes >= 30) return "normal_focus";
  return "distracted";
}

export function computeStreaks(sessions: Session[]): {
  current: number;
  longest: number;
} {
  if (sessions.length === 0) return { current: 0, longest: 0 };

  // Group sessions by date string and sum actualWorkDuration
  const byDate: Record<string, number> = {};
  for (const s of sessions) {
    const date = formatDate(s.timestamp);
    byDate[date] = (byDate[date] ?? 0) + s.actualWorkDuration;
  }

  // Sort dates ascending
  const sortedDates = Object.keys(byDate).sort();

  // Find days with >= 60 minutes of focus
  const qualifyingDates = new Set(
    sortedDates.filter((d) => (byDate[d] ?? 0) >= 60),
  );

  if (qualifyingDates.size === 0) return { current: 0, longest: 0 };

  // Compute longest streak
  let longest = 0;
  let streak = 0;
  let prevDate: Date | null = null;
  for (const d of sortedDates) {
    if (!qualifyingDates.has(d)) {
      streak = 0;
      prevDate = null;
      continue;
    }
    const curr = new Date(d);
    if (prevDate === null) {
      streak = 1;
    } else {
      const diff =
        (curr.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diff <= 1.5) {
        streak += 1;
      } else {
        streak = 1;
      }
    }
    prevDate = curr;
    if (streak > longest) longest = streak;
  }

  // Compute current streak (ending today or yesterday)
  const todayStr = formatDate(Date.now());
  const yesterdayStr = formatDate(Date.now() - 86400000);

  // Walk backwards from today
  let current = 0;
  const allSorted = [...sortedDates].reverse();
  let expectedDate: Date | null = null;

  for (const d of allSorted) {
    if (!qualifyingDates.has(d)) continue;
    if (expectedDate === null) {
      // Must start from today or yesterday
      if (d !== todayStr && d !== yesterdayStr) break;
      current = 1;
      expectedDate = new Date(d);
    } else {
      const curr = new Date(d);
      const diff =
        (expectedDate.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
      if (diff <= 1.5) {
        current += 1;
        expectedDate = curr;
      } else {
        break;
      }
    }
  }

  return { current, longest };
}

function formatTime(ms: number): string {
  const d = new Date(ms);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function formatDate(ms: number): string {
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type IcBackend = {
  saveSession(session: {
    actualWorkDuration: bigint;
    plannedWorkDuration: bigint;
    energyLevel: bigint;
    completed: boolean;
    distractionCount: bigint;
    timestamp: bigint;
    breakDuration: bigint;
    timeOfDay: string;
  }): Promise<void>;
};

declare global {
  interface Window {
    __IC_BACKEND__?: IcBackend;
  }
}

class StorageService {
  getSessions(): Session[] {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Session[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveSession(session: Session): void {
    try {
      const sessions = this.getSessions();
      sessions.push(session);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Storage unavailable — silent fail
    }

    // Optional IC backend sync (fire-and-forget)
    if (typeof window !== "undefined" && window.__IC_BACKEND__) {
      window.__IC_BACKEND__
        .saveSession({
          actualWorkDuration: BigInt(
            Math.round(session.actualWorkDuration * 60),
          ),
          plannedWorkDuration: BigInt(
            Math.round(session.plannedWorkDuration * 60),
          ),
          energyLevel: BigInt(session.energyLevel),
          completed: session.completed,
          distractionCount: BigInt(session.distractionCount),
          timestamp: BigInt(session.timestamp),
          breakDuration: BigInt(Math.round(session.breakDuration * 60)),
          timeOfDay: session.timeOfDay,
        })
        .catch(() => {
          // IC sync failure is non-fatal
        });
    }
  }

  clearSessions(): void {
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Silent fail
    }
  }

  toDDTrackerFormat(): DDTrackerExport[] {
    const sessions = this.getSessions();

    // Group by date
    const byDate: Record<string, Session[]> = {};
    for (const s of sessions) {
      const date = formatDate(s.timestamp);
      if (!byDate[date]) byDate[date] = [];
      byDate[date].push(s);
    }

    // Sort dates ascending, sort sessions within each date by sessionStartTime
    const sortedDates = Object.keys(byDate).sort();

    return sortedDates.map((date) => {
      const dateSessions = byDate[date].sort((a, b) => {
        const aStart = a.sessionStartTime ?? a.timestamp;
        const bStart = b.sessionStartTime ?? b.timestamp;
        return aStart - bStart;
      });

      return {
        date,
        sessions: dateSessions.map((s) => {
          const startMs = s.sessionStartTime ?? s.timestamp;
          const endMs =
            s.sessionEndTime ?? s.timestamp + s.actualWorkDuration * 60000;
          return {
            session_start_time: formatTime(startMs),
            session_end_time: formatTime(endMs),
            energy_level: s.energyLevel,
            energy_note: s.energyNote ?? "",
            work_minutes: s.actualWorkDuration,
            break_minutes: s.breakDuration,
            distraction_count: s.distractionCount,
            session_completed: s.completed,
            tab_switch_events: s.tabSwitchEvents ?? 0,
            break_overrun_minutes: s.breakOverrunMinutes ?? 0,
            session_aborted: s.sessionAborted ?? false,
            session_classification: s.sessionClassification ?? "normal_focus",
          };
        }),
      };
    });
  }

  exportAsJSON(): void {
    const data = this.toDDTrackerFormat();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "focus-sessions.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  exportAsCSV(): void {
    const data = this.toDDTrackerFormat();
    const header =
      "date,session_start_time,session_end_time,energy_level,energy_note,work_minutes,break_minutes,distraction_count,session_completed,tab_switch_events,break_overrun_minutes,session_aborted,session_classification";

    const rows: string[] = [header];
    for (const entry of data) {
      for (const s of entry.sessions) {
        const note = s.energy_note.includes(",")
          ? `"${s.energy_note.replace(/"/g, '""')}"`
          : s.energy_note;
        rows.push(
          [
            entry.date,
            s.session_start_time,
            s.session_end_time,
            s.energy_level,
            note,
            s.work_minutes,
            s.break_minutes,
            s.distraction_count,
            s.session_completed,
            s.tab_switch_events,
            s.break_overrun_minutes,
            s.session_aborted,
            s.session_classification,
          ].join(","),
        );
      }
    }

    const csv = rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "focus-sessions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const storageService = new StorageService();
