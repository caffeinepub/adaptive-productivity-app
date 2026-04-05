import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Flame,
  TrendingDown,
  Zap,
} from "lucide-react";
import { useMemo } from "react";
import { type Session, computeStreaks } from "../services/storage";

interface InsightsPanelProps {
  sessions: Session[];
}

interface Insight {
  icon: React.ElementType;
  color: string;
  text: string;
  key: string;
}

export function InsightsPanel({ sessions }: InsightsPanelProps) {
  const insights = useMemo<Insight[]>(() => {
    if (sessions.length === 0) {
      return [
        {
          icon: Zap,
          color: "#4FB6E8",
          text: "Complete more sessions to see productivity patterns.",
          key: "empty",
        },
      ];
    }

    const results: Insight[] = [];
    const streaks = computeStreaks(sessions);

    // 1. Most productive 2-hour window
    const highEnergySessions = sessions.filter(
      (s) => s.completed && s.energyLevel >= 4,
    );
    if (highEnergySessions.length >= 2) {
      const hourCounts: Record<number, number> = {};
      for (const s of highEnergySessions) {
        const hour = new Date(s.timestamp).getHours();
        for (let h = hour; h <= hour + 1; h++) {
          hourCounts[h] = (hourCounts[h] ?? 0) + 1;
        }
      }
      const bestHour = Object.entries(hourCounts).sort(
        ([, a], [, b]) => b - a,
      )[0]?.[0];
      if (bestHour !== undefined) {
        const h = Number(bestHour);
        const fmt = (n: number) => {
          const ampm = n >= 12 ? "PM" : "AM";
          const h12 = n % 12 || 12;
          return `${h12} ${ampm}`;
        };
        results.push({
          icon: Zap,
          color: "#4FB6E8",
          text: `You are most productive between ${fmt(h)}–${fmt(h + 2)}.`,
          key: "productive-window",
        });
      }
    } else {
      results.push({
        icon: Zap,
        color: "#4FB6E8",
        text: "Complete more sessions to see productivity patterns.",
        key: "no-pattern",
      });
    }

    // 2. Energy dip by time of day
    const lowByTod: Record<string, number> = {};
    for (const s of sessions) {
      if (s.energyLevel <= 2) {
        lowByTod[s.timeOfDay] = (lowByTod[s.timeOfDay] ?? 0) + 1;
      }
    }
    const dipEntries = Object.entries(lowByTod).sort(([, a], [, b]) => b - a);
    if (dipEntries.length > 0) {
      results.push({
        icon: TrendingDown,
        color: "#f97316",
        text: `Energy tends to be lower in the ${dipEntries[0][0]}.`,
        key: "energy-dip",
      });
    }

    // 3. Low-energy failure rate
    const lowEnergy = sessions.filter((s) => s.energyLevel <= 2);
    if (lowEnergy.length > 0) {
      const failed = lowEnergy.filter((s) => !s.completed).length;
      const rate = Math.round((failed / lowEnergy.length) * 100);
      results.push({
        icon: AlertTriangle,
        color: "#eab308",
        text: `Sessions fail more often when energy is low (${rate}% failure rate).`,
        key: "low-energy-fail",
      });
    }

    // 4. Overall completion rate
    const completed = sessions.filter((s) => s.completed).length;
    const rate = Math.round((completed / sessions.length) * 100);
    results.push({
      icon: CheckCircle,
      color: "#22c55e",
      text: `You complete ${rate}% of sessions on average.`,
      key: "completion-rate",
    });

    // 5. Average distraction count
    const totalDistractions = sessions.reduce(
      (sum, s) => sum + s.distractionCount,
      0,
    );
    const avgDistractions = (totalDistractions / sessions.length).toFixed(1);
    results.push({
      icon: Activity,
      color: "#a855f7",
      text: `Your average distraction count is ${avgDistractions} per session.`,
      key: "avg-distractions",
    });

    // NEW RULES

    // 6. Low energy -> high abort rate
    const lowEnergySessions = sessions.filter((s) => s.energyLevel <= 2);
    if (lowEnergySessions.length >= 3) {
      const abortedLow = lowEnergySessions.filter(
        (s) => s.sessionAborted,
      ).length;
      const abortRateLow = abortedLow / lowEnergySessions.length;
      if (abortRateLow > 0.6) {
        results.push({
          icon: AlertTriangle,
          color: "#ef4444",
          text: "Low energy sessions have a high abort rate for you. Consider resting instead.",
          key: "low-energy-abort",
        });
      }
    }

    // 7. Afternoon sessions -> highest distraction count
    const afternoonSessions = sessions.filter(
      (s) => s.timeOfDay === "afternoon",
    );
    const morningSessions = sessions.filter((s) => s.timeOfDay === "morning");
    if (afternoonSessions.length >= 2 && morningSessions.length >= 2) {
      const avgAfternoon =
        afternoonSessions.reduce((sum, s) => sum + s.distractionCount, 0) /
        afternoonSessions.length;
      const avgMorning =
        morningSessions.reduce((sum, s) => sum + s.distractionCount, 0) /
        morningSessions.length;
      if (avgAfternoon > avgMorning * 1.3) {
        results.push({
          icon: TrendingDown,
          color: "#f97316",
          text: "Your afternoon sessions tend to be more distracted. Try shorter sessions after 12pm.",
          key: "afternoon-distracted",
        });
      }
    }

    // 8. Long sessions -> more tab switching
    const longSessions = sessions.filter((s) => s.actualWorkDuration > 60);
    const shortSessions = sessions.filter(
      (s) => s.actualWorkDuration <= 60 && s.actualWorkDuration > 0,
    );
    if (longSessions.length >= 2 && shortSessions.length >= 2) {
      const avgTabLong =
        longSessions.reduce((sum, s) => sum + (s.tabSwitchEvents ?? 0), 0) /
        longSessions.length;
      const avgTabShort =
        shortSessions.reduce((sum, s) => sum + (s.tabSwitchEvents ?? 0), 0) /
        shortSessions.length;
      if (avgTabLong > avgTabShort + 1) {
        results.push({
          icon: Activity,
          color: "#a855f7",
          text: "Longer sessions lead to more tab switching. Consider sessions under 60 minutes.",
          key: "long-tab-switch",
        });
      }
    }

    // 9. Best energy level for completion
    let bestEnergyLevel = 0;
    let bestCompletionRate = 0;
    for (let level = 1; level <= 5; level++) {
      const levelSessions = sessions.filter((s) => s.energyLevel === level);
      if (levelSessions.length >= 2) {
        const levelRate =
          levelSessions.filter((s) => s.completed).length /
          levelSessions.length;
        if (levelRate > bestCompletionRate) {
          bestCompletionRate = levelRate;
          bestEnergyLevel = level;
        }
      }
    }
    if (bestEnergyLevel > 0) {
      results.push({
        icon: CheckCircle,
        color: "#22c55e",
        text: `You complete sessions most successfully at energy level ${bestEnergyLevel}.`,
        key: "best-energy",
      });
    }

    // 10. Streak message
    if (streaks.current >= 3) {
      results.push({
        icon: Flame,
        color: "#f97316",
        text: `You're on a ${streaks.current}-day focus streak. Keep it going!`,
        key: "streak",
      });
    }

    return results.slice(0, 8);
  }, [sessions]);

  return (
    <div className="space-y-3" data-ocid="insights.panel">
      {insights.map((insight, i) => {
        const Icon = insight.icon;
        return (
          <div
            key={insight.key}
            data-ocid={`insights.item.${i + 1}`}
            className="card-surface px-4 py-4 flex items-start gap-3"
          >
            <div
              className="mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `${insight.color}18` }}
            >
              <Icon size={15} style={{ color: insight.color }} />
            </div>
            <p className="text-sm leading-relaxed" style={{ color: "#9aa6b2" }}>
              {insight.text}
            </p>
          </div>
        );
      })}
    </div>
  );
}
