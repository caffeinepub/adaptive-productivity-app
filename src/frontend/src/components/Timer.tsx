interface TimerProps {
  totalSeconds: number;
  secondsLeft: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Timer({
  totalSeconds,
  secondsLeft,
  size = 220,
  strokeWidth = 12,
  label,
}: TimerProps) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0;
  const dashOffset = circumference * (1 - progress);
  const center = size / 2;
  const filterId = `glow-${size}`;

  const fontSize = size >= 280 ? 52 : size >= 220 ? 42 : 32;
  const labelSize = size >= 280 ? 14 : 12;
  const timeStr = formatTime(secondsLeft);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      role="timer"
      aria-label={`Timer: ${timeStr} remaining`}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#2A3138"
          strokeWidth={strokeWidth}
        />

        {/* Progress arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#4FB6E8"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          filter={`url(#${filterId})`}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="timer-digits font-semibold"
          style={{ fontSize, color: "#e8edf2", lineHeight: 1 }}
        >
          {timeStr}
        </span>
        {label && (
          <span
            className="mt-2"
            style={{ fontSize: labelSize, color: "#9aa6b2" }}
          >
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
