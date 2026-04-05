import { useCallback, useEffect, useRef, useState } from "react";

interface UseTimerOptions {
  total: number; // total seconds
  onComplete?: () => void;
  autoStart?: boolean;
}

interface UseTimerReturn {
  secondsLeft: number;
  isRunning: boolean;
  progress: number; // 0 to 1
  start: () => void;
  pause: () => void;
  reset: () => void;
}

export function useTimer({
  total,
  onComplete,
  autoStart = false,
}: UseTimerOptions): UseTimerReturn {
  const [secondsLeft, setSecondsLeft] = useState(total);
  const [isRunning, setIsRunning] = useState(autoStart);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  // Timestamp-based accuracy: records the epoch ms when the timer "started"
  // adjusted so that (Date.now() - startedAt) / 1000 gives elapsed seconds.
  const startedAtRef = useRef<number | null>(null);
  // Track the seconds left at the moment we last paused, so resume is seamless.
  const pausedSecondsRef = useRef(total);

  // Keep the callback ref up to date without re-triggering effects
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Reset when total changes
  useEffect(() => {
    setSecondsLeft(total);
    setIsRunning(autoStart);
    completedRef.current = false;
    startedAtRef.current = null;
    pausedSecondsRef.current = total;
  }, [total, autoStart]);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      if (startedAtRef.current === null) return;
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const remaining = Math.max(0, total - elapsed);
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        setIsRunning(false);
        if (!completedRef.current) {
          completedRef.current = true;
          setTimeout(() => {
            onCompleteRef.current?.();
          }, 0);
        }
      }
    }, 500); // 500ms tick for accuracy without excessive renders

    return () => clearInterval(interval);
  }, [isRunning, total]);

  const start = useCallback(() => {
    completedRef.current = false;
    // Set startedAt so that remaining time matches pausedSecondsRef
    startedAtRef.current =
      Date.now() - (total - pausedSecondsRef.current) * 1000;
    setIsRunning(true);
  }, [total]);

  const pause = useCallback(() => {
    setSecondsLeft((prev) => {
      pausedSecondsRef.current = prev;
      return prev;
    });
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setSecondsLeft(total);
    completedRef.current = false;
    startedAtRef.current = null;
    pausedSecondsRef.current = total;
  }, [total]);

  const progress = total > 0 ? 1 - secondsLeft / total : 0;

  return { secondsLeft, isRunning, progress, start, pause, reset };
}
