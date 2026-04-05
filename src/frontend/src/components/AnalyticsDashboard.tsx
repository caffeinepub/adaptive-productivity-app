import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { type Session, computeStreaks } from "../services/storage";
import { InsightsPanel } from "./InsightsPanel";
import { StatsCard } from "./StatsCard";

interface AnalyticsDashboardProps {
  sessions: Session[];
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "#171b20",
  border: "1px solid #2a3138",
  color: "#e8edf2",
  borderRadius: 8,
  fontSize: 12,
};

const AXIS_TICK = { fill: "#9aa6b2", fontSize: 12 };

function getToday(): string {
  return new Date().toDateString();
}

const CLASSIFICATION_COLORS: Record<string, string> = {
  deep_focus: "#22c55e",
  normal_focus: "#4FB6E8",
  distracted: "#f97316",
  aborted: "#ef4444",
};

export function AnalyticsDashboard({ sessions }: AnalyticsDashboardProps) {
  const todaySessions = sessions.filter(
    (s) => new Date(s.timestamp).toDateString() === getToday(),
  );

  const avgEnergyToday =
    todaySessions.length > 0
      ? (
          todaySessions.reduce((sum, s) => sum + s.energyLevel, 0) /
          todaySessions.length
        ).toFixed(1)
      : "—";

  const avgEnergyAllTime =
    sessions.length > 0
      ? (
          sessions.reduce((sum, s) => sum + s.energyLevel, 0) / sessions.length
        ).toFixed(1)
      : "—";

  const totalFocusToday = todaySessions.reduce(
    (sum, s) => sum + s.actualWorkDuration,
    0,
  );
  const completedToday = todaySessions.filter((s) => s.completed).length;
  const completionRate =
    sessions.length > 0
      ? Math.round(
          (sessions.filter((s) => s.completed).length / sessions.length) * 100,
        )
      : 0;

  // NEW METRICS
  const focusReliability =
    sessions.length > 0
      ? Math.round(
          (sessions.filter((s) => s.completed).length / sessions.length) * 100,
        )
      : 0;

  const deepFocusCount = sessions.filter(
    (s) => s.sessionClassification === "deep_focus",
  ).length;

  const abortRate =
    sessions.length > 0
      ? Math.round(
          (sessions.filter((s) => s.sessionAborted).length / sessions.length) *
            100,
        )
      : 0;

  const streaks = computeStreaks(sessions);

  // Energy distribution
  const energyDist = [1, 2, 3, 4, 5].map((level) => ({
    level: `${level}`,
    count: sessions.filter((s) => s.energyLevel === level).length,
  }));

  // Energy by time of day
  const todOrder = ["morning", "afternoon", "evening", "night"];
  const todData = todOrder.map((tod) => {
    const todSessions = sessions.filter((s) => s.timeOfDay === tod);
    const avg =
      todSessions.length > 0
        ? todSessions.reduce((sum, s) => sum + s.energyLevel, 0) /
          todSessions.length
        : 0;
    return {
      time: tod.charAt(0).toUpperCase() + tod.slice(1),
      avg: Number(avg.toFixed(1)),
    };
  });

  // Focus minutes per day (last 7 days)
  const last7: { day: string; minutes: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayStr = d.toDateString();
    const dayLabel = d.toLocaleDateString([], { weekday: "short" });
    const mins = sessions
      .filter((s) => new Date(s.timestamp).toDateString() === dayStr)
      .reduce((sum, s) => sum + s.actualWorkDuration, 0);
    last7.push({ day: dayLabel, minutes: mins });
  }

  // Distractions per session (last 10)
  const recentSessions = [...sessions].reverse().slice(0, 10);
  const distractionData = recentSessions
    .map((s, i) => ({
      session: `S${recentSessions.length - i}`,
      distractions: s.distractionCount,
    }))
    .reverse();

  // NEW CHART DATA
  // Energy vs Success Rate
  const energyVsSuccess = [1, 2, 3, 4, 5].map((level) => {
    const levelSessions = sessions.filter((s) => s.energyLevel === level);
    const successRate =
      levelSessions.length > 0
        ? Math.round(
            (levelSessions.filter((s) => s.completed).length /
              levelSessions.length) *
              100,
          )
        : 0;
    return { level: `E${level}`, successRate, count: levelSessions.length };
  });

  // Energy vs Avg Distractions
  const energyVsDistractions = [1, 2, 3, 4, 5].map((level) => {
    const levelSessions = sessions.filter((s) => s.energyLevel === level);
    const avgDistractions =
      levelSessions.length > 0
        ? Number(
            (
              levelSessions.reduce((sum, s) => sum + s.distractionCount, 0) /
              levelSessions.length
            ).toFixed(1),
          )
        : 0;
    return { level: `E${level}`, avgDistractions };
  });

  // Time-of-day productivity heatmap (hourly buckets)
  const hourBuckets = [
    { label: "6am", start: 6, end: 9 },
    { label: "9am", start: 9, end: 12 },
    { label: "12pm", start: 12, end: 15 },
    { label: "3pm", start: 15, end: 18 },
    { label: "6pm", start: 18, end: 21 },
    { label: "9pm", start: 21, end: 24 },
  ];
  const todHeatmap = hourBuckets.map(({ label, start, end }) => {
    const bucket = sessions.filter((s) => {
      const h = new Date(s.timestamp).getHours();
      return h >= start && h < end;
    });
    const focusMinutes = bucket.reduce(
      (sum, s) => sum + s.actualWorkDuration,
      0,
    );
    return { label, focusMinutes };
  });

  // Session duration distribution
  const durationBins = [
    { label: "0-15m", min: 0, max: 15 },
    { label: "15-30m", min: 15, max: 30 },
    { label: "30-45m", min: 30, max: 45 },
    { label: "45-60m", min: 45, max: 60 },
    { label: "60-90m", min: 60, max: 90 },
    { label: "90m+", min: 90, max: Number.POSITIVE_INFINITY },
  ];
  const durationDist = durationBins.map(({ label, min, max }) => ({
    label,
    count: sessions.filter(
      (s) => s.actualWorkDuration >= min && s.actualWorkDuration < max,
    ).length,
  }));

  // Productivity signals (last 7 days)
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent7 = sessions.filter((s) => s.timestamp >= sevenDaysAgo);
  const signals: { icon: string; label: string; color: string }[] = [];

  if (recent7.some((s) => s.sessionClassification === "deep_focus")) {
    signals.push({ icon: "🎯", label: "Deep Focus", color: "#22c55e" });
  }
  const avgDistr7 =
    recent7.length > 0
      ? recent7.reduce((sum, s) => sum + s.distractionCount, 0) / recent7.length
      : 0;
  if (avgDistr7 < 1 && recent7.length > 0) {
    signals.push({ icon: "🧘", label: "Low Distraction", color: "#4FB6E8" });
  }
  if (streaks.current >= 2) {
    signals.push({
      icon: "🔥",
      label: `${streaks.current}-Day Streak`,
      color: "#f97316",
    });
  }
  if (recent7.length >= 3) {
    signals.push({
      icon: "✅",
      label: "Consistent Sessions",
      color: "#14b8a6",
    });
  }

  return (
    <div className="space-y-8">
      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatsCard
          label="Energy Today"
          value={avgEnergyToday}
          sublabel="avg level"
          accent
        />
        <StatsCard
          label="Energy All-Time"
          value={avgEnergyAllTime}
          sublabel="avg level"
        />
        <StatsCard
          label="Focus Today"
          value={`${totalFocusToday}m`}
          sublabel="minutes"
        />
        <StatsCard
          label="Sessions Today"
          value={`${completedToday}/${todaySessions.length}`}
          sublabel="completed / started"
        />
        <StatsCard
          label="Completion Rate"
          value={`${completionRate}%`}
          sublabel="all-time"
        />
      </div>

      {/* NEW: Extended stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatsCard
          label="Focus Reliability"
          value={`${focusReliability}%`}
          sublabel="completed / started"
          accent
        />
        <StatsCard
          label="Deep Focus Sessions"
          value={`${deepFocusCount}`}
          sublabel="all-time"
        />
        <StatsCard
          label="Abort Rate"
          value={`${abortRate}%`}
          sublabel="all-time"
        />
        <StatsCard
          label="Current Streak"
          value={`${streaks.current}d`}
          sublabel={`best: ${streaks.longest}d`}
        />
      </div>

      {/* Productivity Signals */}
      {signals.length > 0 && (
        <div>
          <h3
            className="text-sm font-semibold mb-3"
            style={{ color: "#e8edf2" }}
          >
            Productivity Signals
          </h3>
          <div className="flex flex-wrap gap-2">
            {signals.map((signal) => (
              <span
                key={signal.label}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border"
                style={{
                  backgroundColor: `${signal.color}18`,
                  borderColor: `${signal.color}40`,
                  color: signal.color,
                }}
              >
                <span>{signal.icon}</span>
                {signal.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Charts grid — original */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Energy Distribution */}
        <div className="card-surface p-5">
          <h3
            className="text-sm font-semibold mb-4"
            style={{ color: "#e8edf2" }}
          >
            Energy Distribution
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={energyDist}
              margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
              <XAxis
                dataKey="level"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                cursor={{ fill: "rgba(79,182,232,0.05)" }}
              />
              <Bar dataKey="count" fill="#4FB6E8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Energy by Time of Day */}
        <div className="card-surface p-5">
          <h3
            className="text-sm font-semibold mb-4"
            style={{ color: "#e8edf2" }}
          >
            Average Energy by Time of Day
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart
              data={todData}
              margin={{ top: 0, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
              <XAxis
                dataKey="time"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Line
                type="monotone"
                dataKey="avg"
                stroke="#4FB6E8"
                strokeWidth={2}
                dot={{ fill: "#4FB6E8", r: 4 }}
                activeDot={{ r: 6, fill: "#4FB6E8" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Focus Minutes per Day */}
        <div className="card-surface p-5">
          <h3
            className="text-sm font-semibold mb-4"
            style={{ color: "#e8edf2" }}
          >
            Focus Minutes (Last 7 Days)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={last7}
              margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
              <XAxis
                dataKey="day"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                cursor={{ fill: "rgba(79,182,232,0.05)" }}
              />
              <Bar dataKey="minutes" fill="#4FB6E8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Distractions per Session */}
        <div className="card-surface p-5">
          <h3
            className="text-sm font-semibold mb-4"
            style={{ color: "#e8edf2" }}
          >
            Distractions per Session (Recent)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={distractionData}
              margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
              <XAxis
                dataKey="session"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                cursor={{ fill: "rgba(79,182,232,0.05)" }}
              />
              <Bar
                dataKey="distractions"
                fill="#4FB6E8"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* NEW: Behavioral correlation charts */}
      <div>
        <h3 className="text-sm font-semibold mb-4" style={{ color: "#e8edf2" }}>
          Behavioral Analysis
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Energy vs Success Rate */}
          <div className="card-surface p-5">
            <h4
              className="text-xs font-semibold mb-4"
              style={{ color: "#9aa6b2" }}
            >
              Energy Level vs Session Success Rate
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={energyVsSuccess}
                margin={{ top: 0, right: 0, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
                <XAxis
                  dataKey="level"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(79,182,232,0.05)" }}
                  formatter={(value: number) => [`${value}%`, "Success Rate"]}
                />
                <Bar
                  dataKey="successRate"
                  fill="#22c55e"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Energy vs Avg Distractions */}
          <div className="card-surface p-5">
            <h4
              className="text-xs font-semibold mb-4"
              style={{ color: "#9aa6b2" }}
            >
              Energy Level vs Avg Distractions
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={energyVsDistractions}
                margin={{ top: 0, right: 0, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
                <XAxis
                  dataKey="level"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(79,182,232,0.05)" }}
                  formatter={(value: number) => [value, "Avg Distractions"]}
                />
                <Bar
                  dataKey="avgDistractions"
                  fill="#f97316"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Time-of-Day Productivity Heatmap */}
          <div className="card-surface p-5">
            <h4
              className="text-xs font-semibold mb-4"
              style={{ color: "#9aa6b2" }}
            >
              Time-of-Day Focus Minutes
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={todHeatmap}
                margin={{ top: 0, right: 0, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
                <XAxis
                  dataKey="label"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(79,182,232,0.05)" }}
                  formatter={(value: number) => [`${value}m`, "Focus Minutes"]}
                />
                <Bar
                  dataKey="focusMinutes"
                  fill="#14b8a6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Session Duration Distribution */}
          <div className="card-surface p-5">
            <h4
              className="text-xs font-semibold mb-4"
              style={{ color: "#9aa6b2" }}
            >
              Session Duration Distribution
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={durationDist}
                margin={{ top: 0, right: 0, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2B333B" />
                <XAxis
                  dataKey="label"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(79,182,232,0.05)" }}
                  formatter={(value: number) => [value, "Sessions"]}
                />
                <Bar dataKey="count" fill="#a855f7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Insights */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold" style={{ color: "#e8edf2" }}>
          Pattern Insights
        </h3>
        <InsightsPanel sessions={sessions} />
      </div>

      {/* Classification legend */}
      {sessions.some((s) => s.sessionClassification) && (
        <div className="flex flex-wrap gap-3">
          {Object.entries(CLASSIFICATION_COLORS).map(([key, color]) => (
            <span
              key={key}
              className="flex items-center gap-1.5 text-xs"
              style={{ color: "#9aa6b2" }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              {key.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
