# Adaptive Focus & Energy Manager — Behavior Intelligence Upgrade

## Current State

The app is a functional adaptive focus timer built in React + TypeScript with localStorage.

Core existing features:
- `Session` interface in `storage.ts`: id, timestamp, energyLevel, plannedWorkDuration, actualWorkDuration, breakDuration, completed, timeOfDay, distractionCount, energyNote, sessionStartTime, sessionEndTime
- `DDTrackerSession` and `DDTrackerExport` interfaces for export
- `useSession` hook manages phase (idle/focusing/breaking), start/stop/complete session logic, saves to localStorage
- `useTimer` hook: timestamp-based accurate countdown
- `FocusScreen`: fullscreen overlay with timer, distraction counter, stop button (no abort dialog)
- `BreakScreen`: fullscreen with countdown and suggestion
- `Dashboard`: energy selector, stats (today), session status panel, recent activity
- `Analytics`: export buttons, charts (energy dist, avg by ToD, focus minutes/day, distractions/session), insights panel
- `History`: flat list, no filters, clear/export buttons
- `InsightsPanel`: 5 rule-based insights
- `AnalyticsDashboard`: 4 charts + stats row

## Requested Changes (Diff)

### Add

**Session data fields:**
- `tab_switch_events: number` — count of visibility change events during session
- `session_aborted: boolean` — true if user confirmed abort
- `break_overrun_minutes: number` — minutes break exceeded planned duration
- `session_classification: 'deep_focus' | 'normal_focus' | 'distracted' | 'aborted'`
- `break_start_time?: number` — epoch ms when break started
- `break_end_time?: number` — epoch ms when break ended
- `expected_break_duration: number` — planned break minutes
- `actual_break_duration: number` — real break minutes taken

**Focus mode enhancements:**
- SVG circular progress ring around timer (replaces/supplements linear progress bar)
- Abort confirmation dialog: "Ending this session early will be recorded as an aborted focus attempt." with Continue/Abort options
- Tab visibility change listener — increment tab_switch_events counter
- Inactivity detection: 10+ minutes with no interaction → log idle flag in session (could be a boolean `possibly_idle`)
- Hide navigation sidebar during active sessions

**Break management:**
- Track `break_start_time` when break phase begins
- On break complete or skip, calculate `actual_break_duration` and `break_overrun_minutes`
- If break ends early (user skips), record actual time

**Session classification logic (pure function):**
```
classifySession(work_minutes, distraction_count, tab_switch_events, aborted):
  if aborted → 'aborted'
  if work_minutes >= 60 && distraction_count <= 2 → 'deep_focus'
  if distraction_count > 5 || tab_switch_events > 5 → 'distracted'
  if work_minutes >= 30 → 'normal_focus'
  else → 'distracted'
```

**Analytics — new metrics:**
- Session success rate (completed / started)
- Abort rate
- Deep focus session count
- Average energy level (all-time)
- Distraction frequency (avg per session)
- Focus Reliability % (completed / started)
- Current streak and longest streak (days with ≥60 focus minutes)

**Analytics — new charts:**
- Energy vs session success rate (scatter or bar by energy level showing completion %)
- Energy vs avg distractions (bar by energy level)
- Time-of-day productivity heatmap (bar/cell grid by hour buckets)
- Session duration distribution (histogram)

**Pattern detection engine (in InsightsPanel or new PatternInsights component):**
- Energy ≤ 2 + high abort rate → insight
- Afternoon sessions → highest distraction count → insight
- Long sessions (>60 min) → more tab switching → insight
- Best performing energy level → "You complete sessions most successfully at energy level X."

**Productivity signals (positive):**
- Deep focus badge for sessions classified deep_focus
- Low distraction session signal
- Consistent focus streak notification

**Adaptive session recommendation (on Dashboard, pre-session):**
- Analyze last 7 days sessions
- If high abort rate at long durations → recommend shorter session (show recommended duration)
- If high distraction at low energy → recommend higher break frequency
- Display recommendation card before starting session

**Real-time session status panel (Dashboard):**
- Today's focus minutes
- Sessions completed count
- Abort count today
- Current distraction count (live during session)

**History filters:**
- Filter by date range
- Filter by energy level
- Filter by session_classification
- Filter by completion status (completed/aborted/all)

**Export schema update:**
- Add all new fields to JSON/CSV export: tab_switch_events, session_aborted, break_overrun_minutes, session_classification
- DDTrackerSession interface must include: date, session_start_time, session_end_time, energy_level, energy_note, work_minutes, break_minutes, distraction_count, tab_switch_events, break_overrun_minutes, session_completed, session_aborted, session_classification

**Focus streak tracking:**
- Compute daily focus minutes from session history
- Current streak = consecutive days ending today with ≥60 focus minutes
- Longest streak = max consecutive days
- Display on Analytics page and/or Dashboard

### Modify

- `Session` interface in `storage.ts` — add new fields (backward-compatible with optional fields)
- `useSession` hook — track tab_switch_events, break timing, emit aborted flag, pass break timing to saveSession
- `FocusScreen` — add abort dialog, progress ring, tab listener, inactivity timer
- `BreakScreen` — pass break_start_time, compute overrun on complete
- `App.tsx` — hide Sidebar when phase !== 'idle'; pass new props through
- `Dashboard.tsx` — add recommendation card, add real-time status panel with new fields
- `Analytics.tsx` — add advanced metrics, streak display, productivity signals
- `AnalyticsDashboard.tsx` — add 4 new charts
- `InsightsPanel.tsx` — upgrade pattern detection with new rules using classification/tab_switch data
- `History.tsx` — add filter bar (date, energy, classification, completion)
- `storageService.toDDTrackerFormat()` — map new fields to export
- `storageService.exportAsCSV()` — add new columns

### Remove

- Nothing removed; purely additive upgrade

## Implementation Plan

1. **storage.ts** — Extend `Session` interface with new behavioral fields (all optional for backward compat). Update `DDTrackerSession` interface. Extend `toDDTrackerFormat()` and `exportAsCSV()` to map new fields. Add `classifySession()` pure function. Add `computeStreaks()` helper.

2. **useSession.ts** — Add `tabSwitchEvents` counter (document.addEventListener('visibilitychange')). Add `breakStartTime` tracking. Add `abortSession()` action distinct from `stopSession()`. Pass all new fields to `storageService.saveSession()`. Track inactivity via last interaction timestamp.

3. **FocusScreen.tsx** — Add circular SVG progress ring. Add abort confirmation dialog state. Wire tab switch listener. Add inactivity detection (10 min no interaction). Show navigation-hiding is handled by App.tsx.

4. **BreakScreen.tsx** — Accept `breakStartTime` prop. On break complete callback, compute actual duration and overrun.

5. **App.tsx** — Hide Sidebar when `state.phase !== 'idle'`. Thread new props (tabSwitchEvents, abort dialog control, break timing) through to components.

6. **Dashboard.tsx** — Add `AdaptiveRecommendation` card (analyze last 7 days). Add `RealTimeStatusPanel` with live today stats + current distraction count.

7. **AnalyticsDashboard.tsx** — Add 4 new charts: energy vs success rate, energy vs distractions, time-of-day heatmap, session duration distribution. Add Focus Reliability %, streak display, productivity signals.

8. **InsightsPanel.tsx** — Add new pattern rules using classification, tab_switch_events, and energy data.

9. **History.tsx** — Add filter bar with 4 filter dimensions. Filter displayed sessions reactively.

10. **Validate** — TypeScript, lint, build checks pass.
