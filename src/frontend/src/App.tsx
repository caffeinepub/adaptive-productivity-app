import { useCallback, useRef, useState } from "react";
import { BreakScreen } from "./components/BreakScreen";
import { FocusScreen } from "./components/FocusScreen";
import { Sidebar } from "./components/Sidebar";
import { useSession } from "./hooks/useSession";
import { useTimer } from "./hooks/useTimer";
import { Analytics } from "./pages/Analytics";
import { Dashboard } from "./pages/Dashboard";
import { History } from "./pages/History";
import { ENERGY_CONFIG } from "./services/energyConfig";
import { type Session, storageService } from "./services/storage";

type Page = "dashboard" | "analytics" | "history";

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [sessions, setSessions] = useState<Session[]>(() =>
    storageService.getSessions(),
  );
  const [energyNote, setEnergyNote] = useState("");

  const refreshSessions = useCallback(() => {
    setSessions(storageService.getSessions());
  }, []);

  const focusTimerRef = useRef<{
    reset: () => void;
    start: () => void;
    pause: () => void;
  } | null>(null);
  const breakTimerRef = useRef<{ reset: () => void; start: () => void } | null>(
    null,
  );

  const handleWorkComplete = useCallback(() => {
    // Handled via state transition; break timer starts via phase change
  }, []);

  const handleBreakComplete = useCallback(() => {
    // Handled via session hook
  }, []);

  const {
    state,
    startSession,
    addDistraction,
    stopSession,
    abortSession,
    onWorkComplete,
    onBreakComplete,
    setEnergyLevel,
  } = useSession(refreshSessions);

  const focusConfig =
    ENERGY_CONFIG[state.energyLevel as keyof typeof ENERGY_CONFIG];
  const focusTotalSeconds = focusConfig.workMinutes * 60;
  const breakTotalSeconds = focusConfig.breakMinutes * 60;

  const focusTimer = useTimer({
    total: focusTotalSeconds,
    onComplete: onWorkComplete,
    autoStart: false,
  });

  const breakTimer = useTimer({
    total: breakTotalSeconds,
    onComplete: onBreakComplete,
    autoStart: false,
  });

  // Keep refs updated
  focusTimerRef.current = focusTimer;
  breakTimerRef.current = breakTimer;

  const phaseRef = useRef(state.phase);

  const startFocusTimer = useCallback(() => {
    focusTimerRef.current?.reset();
    setTimeout(() => focusTimerRef.current?.start(), 50);
  }, []);

  const startBreakTimer = useCallback(() => {
    breakTimerRef.current?.reset();
    setTimeout(() => breakTimerRef.current?.start(), 50);
  }, []);

  if (phaseRef.current !== state.phase) {
    phaseRef.current = state.phase;
    if (state.phase === "focusing") {
      startFocusTimer();
    } else if (state.phase === "breaking") {
      startBreakTimer();
    }
  }

  const handleStartSession = useCallback(() => {
    startSession(state.energyLevel, energyNote);
    setEnergyNote("");
  }, [startSession, state.energyLevel, energyNote]);

  const handleStop = useCallback(() => {
    focusTimer.pause();
    stopSession(false);
  }, [focusTimer, stopSession]);

  const handleAbort = useCallback(() => {
    focusTimer.pause();
    abortSession();
    refreshSessions();
  }, [focusTimer, abortSession, refreshSessions]);

  // Compute today stats for Dashboard
  const today = new Date().toDateString();
  const todaySessions = sessions.filter(
    (s) => new Date(s.timestamp).toDateString() === today,
  );
  const abortCountToday = todaySessions.filter((s) => s.sessionAborted).length;

  // Suppress unused warnings
  void handleWorkComplete;
  void handleBreakComplete;

  const isInSession = state.phase !== "idle";

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0b0d0f" }}>
      {/* Fullscreen overlays */}
      {state.phase === "focusing" && (
        <FocusScreen
          energyLevel={state.energyLevel}
          totalSeconds={focusTotalSeconds}
          secondsLeft={focusTimer.secondsLeft}
          distractionCount={state.distractionCount}
          tabSwitchEvents={state.tabSwitchEvents}
          onAddDistraction={addDistraction}
          onStop={handleStop}
          onAbort={handleAbort}
        />
      )}

      {state.phase === "breaking" && (
        <BreakScreen
          totalSeconds={breakTotalSeconds}
          secondsLeft={breakTimer.secondsLeft}
          breakStartTime={state.breakStartTime ?? undefined}
          expectedBreakMinutes={state.plannedBreakMinutes}
        />
      )}

      {/* Main layout — hide sidebar during sessions */}
      <div className="flex min-h-screen">
        {!isInSession && (
          <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
        )}

        {/* Main content */}
        <main
          className="flex-1 min-h-screen overflow-y-auto"
          style={{
            marginLeft: isInSession ? 0 : 248,
            padding: isInSession ? "0" : "2rem 2.5rem",
          }}
        >
          {currentPage === "dashboard" && (
            <Dashboard
              sessions={sessions}
              phase={state.phase}
              energyLevel={state.energyLevel}
              onEnergyChange={setEnergyLevel}
              onStartSession={handleStartSession}
              energyNote={energyNote}
              onEnergyNoteChange={setEnergyNote}
              focusSecondsLeft={focusTimer.secondsLeft}
              focusTotalSeconds={focusTotalSeconds}
              breakSecondsLeft={breakTimer.secondsLeft}
              breakTotalSeconds={breakTotalSeconds}
              abortCount={abortCountToday}
              currentDistractionCount={state.distractionCount}
            />
          )}

          {currentPage === "analytics" && <Analytics sessions={sessions} />}

          {currentPage === "history" && (
            <History sessions={sessions} onClear={refreshSessions} />
          )}
        </main>
      </div>
    </div>
  );
}
