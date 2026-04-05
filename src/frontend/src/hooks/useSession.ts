import { useCallback, useEffect, useRef, useState } from "react";
import { ENERGY_CONFIG } from "../services/energyConfig";
import {
  classifySession,
  getTimeOfDay,
  storageService,
} from "../services/storage";

export type SessionPhase = "idle" | "focusing" | "breaking";

export interface SessionState {
  phase: SessionPhase;
  energyLevel: number;
  energyNote: string;
  startTime: number | null;
  sessionStartTime: number | null;
  distractionCount: number;
  plannedWorkMinutes: number;
  plannedBreakMinutes: number;
  // NEW
  tabSwitchEvents: number;
  breakStartTime: number | null;
  isAborted: boolean;
  possiblyIdle: boolean;
}

const DEFAULT_STATE: SessionState = {
  phase: "idle",
  energyLevel: 3,
  energyNote: "",
  startTime: null,
  sessionStartTime: null,
  distractionCount: 0,
  plannedWorkMinutes: 45,
  plannedBreakMinutes: 10,
  tabSwitchEvents: 0,
  breakStartTime: null,
  isAborted: false,
  possiblyIdle: false,
};

export function useSession(onSessionSaved?: () => void) {
  const [state, setState] = useState<SessionState>(DEFAULT_STATE);

  // Refs to avoid stale closures in event listeners
  const visibilityHandlerRef = useRef<(() => void) | null>(null);
  const lastInteractionRef = useRef<number>(Date.now());
  const idleCheckIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  const removeVisibilityListener = useCallback(() => {
    if (visibilityHandlerRef.current) {
      document.removeEventListener(
        "visibilitychange",
        visibilityHandlerRef.current,
      );
      visibilityHandlerRef.current = null;
    }
  }, []);

  const clearIdleCheck = useCallback(() => {
    if (idleCheckIntervalRef.current) {
      clearInterval(idleCheckIntervalRef.current);
      idleCheckIntervalRef.current = null;
    }
  }, []);

  // Idle detection interval during focus phase
  useEffect(() => {
    if (state.phase === "focusing") {
      idleCheckIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - lastInteractionRef.current;
        if (elapsed > 10 * 60 * 1000) {
          setState((prev) => ({ ...prev, possiblyIdle: true }));
        }
      }, 60 * 1000);
    } else {
      clearIdleCheck();
    }
    return clearIdleCheck;
  }, [state.phase, clearIdleCheck]);

  // Cleanup listeners on unmount
  useEffect(() => {
    return () => {
      removeVisibilityListener();
      clearIdleCheck();
    };
  }, [removeVisibilityListener, clearIdleCheck]);

  const startSession = useCallback(
    (energyLevel: number, energyNote?: string) => {
      const config = ENERGY_CONFIG[energyLevel as keyof typeof ENERGY_CONFIG];
      const now = Date.now();
      lastInteractionRef.current = now;

      // Setup tab switch tracking
      removeVisibilityListener();
      const handler = () => {
        if (document.hidden) {
          setState((prev) => ({
            ...prev,
            tabSwitchEvents: prev.tabSwitchEvents + 1,
          }));
        }
      };
      visibilityHandlerRef.current = handler;
      document.addEventListener("visibilitychange", handler);

      setState({
        phase: "focusing",
        energyLevel,
        energyNote: energyNote ?? "",
        startTime: now,
        sessionStartTime: now,
        distractionCount: 0,
        plannedWorkMinutes: config.workMinutes,
        plannedBreakMinutes: config.breakMinutes,
        tabSwitchEvents: 0,
        breakStartTime: null,
        isAborted: false,
        possiblyIdle: false,
      });
    },
    [removeVisibilityListener],
  );

  const addDistraction = useCallback(() => {
    lastInteractionRef.current = Date.now();
    setState((prev) => ({
      ...prev,
      distractionCount: prev.distractionCount + 1,
    }));
  }, []);

  const stopSession = useCallback(
    (aborted = false) => {
      setState((prev) => {
        if (prev.phase !== "focusing") return prev;
        const now = Date.now();
        const elapsedMs = prev.startTime ? now - prev.startTime : 0;
        const actualWorkMinutes = elapsedMs / 1000 / 60;
        const classification = classifySession(
          actualWorkMinutes,
          prev.distractionCount,
          prev.tabSwitchEvents,
          aborted,
        );

        storageService.saveSession({
          id: `session_${now}`,
          timestamp: prev.sessionStartTime ?? now,
          energyLevel: prev.energyLevel,
          plannedWorkDuration: prev.plannedWorkMinutes,
          actualWorkDuration: Math.round(actualWorkMinutes),
          breakDuration: 0,
          completed: false,
          timeOfDay: getTimeOfDay(prev.sessionStartTime ?? now),
          distractionCount: prev.distractionCount,
          energyNote: prev.energyNote || undefined,
          sessionStartTime: prev.sessionStartTime ?? undefined,
          sessionEndTime: now,
          tabSwitchEvents: prev.tabSwitchEvents,
          sessionAborted: aborted,
          sessionClassification: classification,
          possiblyIdle: prev.possiblyIdle,
        });

        onSessionSaved?.();
        return DEFAULT_STATE;
      });
      removeVisibilityListener();
      clearIdleCheck();
    },
    [onSessionSaved, removeVisibilityListener, clearIdleCheck],
  );

  const abortSession = useCallback(() => {
    stopSession(true);
  }, [stopSession]);

  const onWorkComplete = useCallback(() => {
    setState((prev) => {
      if (prev.phase !== "focusing") return prev;
      const now = Date.now();
      return { ...prev, phase: "breaking", breakStartTime: now };
    });
    removeVisibilityListener();
    clearIdleCheck();
  }, [removeVisibilityListener, clearIdleCheck]);

  const onBreakComplete = useCallback(
    (overrunMinutes = 0) => {
      setState((prev) => {
        if (prev.phase !== "breaking") return prev;
        const now = Date.now();
        const breakStart = prev.breakStartTime ?? now;
        const actualBreakMinutes = (now - breakStart) / 1000 / 60;
        const breakOverrun =
          overrunMinutes > 0
            ? overrunMinutes
            : Math.max(0, actualBreakMinutes - prev.plannedBreakMinutes);
        const classification = classifySession(
          prev.plannedWorkMinutes,
          prev.distractionCount,
          prev.tabSwitchEvents,
          false,
        );

        storageService.saveSession({
          id: `session_${now}`,
          timestamp: prev.sessionStartTime ?? now,
          energyLevel: prev.energyLevel,
          plannedWorkDuration: prev.plannedWorkMinutes,
          actualWorkDuration: prev.plannedWorkMinutes,
          breakDuration: prev.plannedBreakMinutes,
          completed: true,
          timeOfDay: getTimeOfDay(prev.sessionStartTime ?? now),
          distractionCount: prev.distractionCount,
          energyNote: prev.energyNote || undefined,
          sessionStartTime: prev.sessionStartTime ?? undefined,
          sessionEndTime: now,
          tabSwitchEvents: prev.tabSwitchEvents,
          sessionAborted: false,
          breakOverrunMinutes: Math.round(breakOverrun),
          sessionClassification: classification,
          breakStartTime: breakStart,
          breakEndTime: now,
          expectedBreakDuration: prev.plannedBreakMinutes,
          actualBreakDuration: Math.round(actualBreakMinutes),
          possiblyIdle: prev.possiblyIdle,
        });

        onSessionSaved?.();
        return DEFAULT_STATE;
      });
    },
    [onSessionSaved],
  );

  const setEnergyLevel = useCallback((level: number) => {
    const config = ENERGY_CONFIG[level as keyof typeof ENERGY_CONFIG];
    setState((prev) => ({
      ...prev,
      energyLevel: level,
      plannedWorkMinutes: config.workMinutes,
      plannedBreakMinutes: config.breakMinutes,
    }));
  }, []);

  return {
    state,
    startSession,
    addDistraction,
    stopSession,
    abortSession,
    onWorkComplete,
    onBreakComplete,
    setEnergyLevel,
  };
}
