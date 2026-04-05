export const ENERGY_CONFIG = {
  1: { label: "Terrible", workMinutes: 0, breakMinutes: 0, recovery: true },
  2: { label: "Low", workMinutes: 25, breakMinutes: 10, recovery: false },
  3: { label: "Okay", workMinutes: 45, breakMinutes: 10, recovery: false },
  4: { label: "Good", workMinutes: 60, breakMinutes: 10, recovery: false },
  5: { label: "Focused", workMinutes: 90, breakMinutes: 20, recovery: false },
} as const;

export type EnergyLevel = keyof typeof ENERGY_CONFIG;

export const ENERGY_COLORS: Record<number, string> = {
  1: "#ef4444", // red
  2: "#f97316", // orange
  3: "#eab308", // yellow
  4: "#14b8a6", // teal
  5: "#4FB6E8", // cyan
};

export const ENERGY_BADGE_CLASSES: Record<number, string> = {
  1: "bg-red-500/20 text-red-400 border-red-500/30",
  2: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  3: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  4: "bg-teal-500/20 text-teal-400 border-teal-500/30",
  5: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
};
