import { ENERGY_CONFIG } from "../services/energyConfig";

interface EnergySelectorProps {
  value: number;
  onChange: (level: number) => void;
}

export function EnergySelector({ value, onChange }: EnergySelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {([1, 2, 3, 4, 5] as const).map((level) => {
        const config = ENERGY_CONFIG[level];
        const isSelected = value === level;

        return (
          <button
            key={level}
            type="button"
            data-ocid={`energy.${level}.toggle`}
            onClick={() => onChange(level)}
            className={[
              "flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-medium transition-all duration-200",
              isSelected
                ? "border-transparent text-[#0b0d0f] font-semibold cyan-glow"
                : "border-[#2a3138] text-[#9aa6b2] hover:border-[#4FB6E8]/40 hover:text-[#e8edf2]",
            ].join(" ")}
            style={{
              backgroundColor: isSelected ? "#4FB6E8" : "#1a1f25",
              boxShadow: isSelected
                ? "0 0 12px rgba(79, 182, 232, 0.35)"
                : undefined,
            }}
          >
            <span
              className="flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold"
              style={{
                backgroundColor: isSelected ? "rgba(0,0,0,0.2)" : "#2a3138",
                color: isSelected ? "#0b0d0f" : "#9aa6b2",
              }}
            >
              {level}
            </span>
            <span>{config.label}</span>
          </button>
        );
      })}
    </div>
  );
}
