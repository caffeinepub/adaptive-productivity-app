import { BarChart2, History, LayoutDashboard, Zap } from "lucide-react";

type Page = "dashboard" | "analytics" | "history";

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

const NAV_ITEMS: { page: Page; label: string; icon: React.ElementType }[] = [
  { page: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { page: "analytics", label: "Analytics", icon: BarChart2 },
  { page: "history", label: "History", icon: History },
];

export function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  return (
    <aside
      className="fixed top-0 left-0 h-full flex flex-col z-10"
      style={{
        width: 248,
        backgroundColor: "#111417",
        borderRight: "1px solid #2a3138",
      }}
    >
      {/* Logo */}
      <div className="px-6 py-7 border-b" style={{ borderColor: "#2a3138" }}>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: "#4FB6E8",
              boxShadow: "0 0 12px rgba(79,182,232,0.4)",
            }}
          >
            <Zap size={18} className="text-[#0b0d0f]" fill="#0b0d0f" />
          </div>
          <div>
            <div className="text-base font-bold" style={{ color: "#e8edf2" }}>
              FlowState
            </div>
            <div className="text-xs" style={{ color: "#6c7680" }}>
              Productivity App
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ page, label, icon: Icon }) => {
          const isActive = currentPage === page;
          return (
            <button
              key={page}
              type="button"
              data-ocid={`nav.${page}.link`}
              onClick={() => onNavigate(page)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150"
              style={{
                backgroundColor: isActive
                  ? "rgba(79,182,232,0.1)"
                  : "transparent",
                color: isActive ? "#4FB6E8" : "#9aa6b2",
                boxShadow: isActive
                  ? "inset 0 0 0 1px rgba(79,182,232,0.2)"
                  : undefined,
              }}
            >
              <Icon size={17} />
              {label}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t" style={{ borderColor: "#2a3138" }}>
        <p className="text-xs" style={{ color: "#6c7680" }}>
          © {new Date().getFullYear()}{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#9aa6b2] transition-colors"
          >
            caffeine.ai
          </a>
        </p>
      </div>
    </aside>
  );
}
