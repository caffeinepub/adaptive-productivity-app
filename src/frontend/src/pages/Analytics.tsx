import { Download, FileText } from "lucide-react";
import { AnalyticsDashboard } from "../components/AnalyticsDashboard";
import { InsightsPanel } from "../components/InsightsPanel";
import { SessionHistory } from "../components/SessionHistory";
import { type Session, storageService } from "../services/storage";

interface AnalyticsProps {
  sessions: Session[];
}

export function Analytics({ sessions }: AnalyticsProps) {
  return (
    <div className="space-y-8" data-ocid="analytics.page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold" style={{ color: "#e8edf2" }}>
          Analytics
        </h1>
        <p className="mt-1 text-base" style={{ color: "#9aa6b2" }}>
          Understand your focus patterns and energy trends.
        </p>
      </div>

      {/* Export section */}
      <div
        className="p-4 rounded-xl flex flex-wrap items-center justify-between gap-4"
        style={{
          backgroundColor: "#111417",
          border: "1px solid #2a3138",
        }}
        data-ocid="analytics.export.section"
      >
        <div>
          <p className="text-sm font-medium" style={{ color: "#e8edf2" }}>
            Export Session Data
          </p>
          <p className="text-xs mt-0.5" style={{ color: "#6c7680" }}>
            Export your session data for use with DD Tracker.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-ocid="analytics.export_json.button"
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
            data-ocid="analytics.export_csv.button"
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
        </div>
      </div>

      {/* Dashboard charts + insights */}
      <AnalyticsDashboard sessions={sessions} />

      {/* Full session history */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold" style={{ color: "#e8edf2" }}>
          All Sessions
        </h2>
        <SessionHistory sessions={sessions} />
      </div>
    </div>
  );
}
