interface StatsCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: boolean;
}

export function StatsCard({
  label,
  value,
  sublabel,
  accent = false,
}: StatsCardProps) {
  return (
    <div
      className="card-surface p-5 flex flex-col gap-1"
      data-ocid="stats.card"
    >
      <span
        className="text-xs font-medium uppercase tracking-wider"
        style={{ color: "#6c7680" }}
      >
        {label}
      </span>
      <span
        className="text-3xl font-semibold leading-none"
        style={{ color: accent ? "#4FB6E8" : "#e8edf2" }}
      >
        {value}
      </span>
      {sublabel && (
        <span className="text-xs" style={{ color: "#9aa6b2" }}>
          {sublabel}
        </span>
      )}
    </div>
  );
}
