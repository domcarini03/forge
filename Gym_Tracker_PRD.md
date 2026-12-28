# Gym Tracker — Product Requirements Document
Version 1.0 · Finalized requirements and proposed design direction · December 22, 2026

## 1. Product goal
Create a personal, iPhone-first gym tracker that is faster than a spreadsheet, has no feature paywalls or advertising, works offline after initial setup, and keeps the user's workout history portable. The app should not require a paid AI API or a subscription to use its core functionality.

Working name: Forge (placeholder, not a branding decision).
Primary user: one person. Default units: pounds and miles, with kg and km configurable. Five strength sessions per week; split is Push, Pull, Legs, Upper, Lower. On-device storage with exportable backups is confirmed; no account or cloud synchronization. Target: modern iPhone Safari and installed web app, with desktop support for reviewing data.

## 2. Product principles
- Logging a set should take seconds; use large thumb-friendly controls.
- Previous performance is visible while logging, but never automatically counted as completed.
- Everything works without a connection once assets are cached.
- Keep the app private by keeping personal entries on device by default.
- Users own their records: complete JSON backup and restore, readable CSV export.
- No fabricated historical workout data; empty states explain how to get started.
- Do not make exercise prescriptions based on pain or medical symptoms.

## 3. Version 1
### 3.1 Home
Show today's date, weekly strength sessions versus default goal of five, a compact calendar strip, last workout, next saved routine if selected, and recent records. Main actions: start workout, resume draft, log standalone cardio.

### 3.2 Workout logging
- Start empty session or from a saved routine; name and date can be changed.
- Add, reorder, replace, and remove exercises from a searchable library.
- Add, edit, complete, and delete individual sets; record load, reps, optional per-set RPE (1–10), with a short scale guide and optional session RPE, notes, and set type (working, warm-up, drop, failure).
- Provide bodyweight/assisted and timed exercise modes; assistance is a distinct value, not negative lifted weight.
- Display prior comparable completed sets for the same exercise, plus previous session date. Allow copying targets, but require explicit completion.
- Support multiple exercise entries and multiple sessions on one date.
- Supersets: group two or more exercises, display rounds and log each set separately. Drop sets: record main set and each load/repetition segment separately, grouped by parent ID; each completed segment contributes once to eligible volume. Never inflate working-set or PR counts through duplication.
- Persist draft changes immediately. Finish workout saves completed sets and cardio; prompt before discarding incomplete sets or deleting a session.
- Record start/end timestamps, elapsed time, and optional session rating/notes.
- Rest timer: visible during workout; configurable goal presets (strength 3 minutes, hypertrophy 2 minutes, muscular endurance 1 minute as initial UI defaults, not individualized prescriptions), per-exercise override and manual adjustment. Auto-start on set completion when enabled; for supersets, optionally start after the final exercise in a round. Pause/resume, +15/−15 seconds, restart, skip, optional sound/haptic feedback when supported. Store start/end timestamps to recover elapsed time after backgrounding. Background/locked-screen alerts are best effort and not guaranteed on iOS. Rest defaults are editable based on the user's needs and exercise.
- Show summary of completed sets, duration, volume (where applicable), records and cardio.

### 3.3 Exercise library and routines
- Seed an original list of common gym exercises, muscle groups (primary and secondary), equipment and logging modes. No copied proprietary images or text.
- Create and rename custom exercises. Stable identifiers keep history connected. Archive instead of hard-deleting used exercises.
- Create, clone, rename, edit and delete templates with ordered exercises, proposed rep ranges, target sets and optional rest times. Templates can be flexibly reused; changing them never rewrites historical sessions.
- Include five editable routine shells: Push, Pull, Legs, Upper, Lower, in that order. Let user add actual exercises and set/rep targets; do not impose a rigid calendar schedule. Allow blank, reordered, repeated, or skipped routines.

### 3.4 Cardio
- Log inside a workout or separately. Types: treadmill, outdoor run/walk, cycling, stair climber, elliptical, rower, other.
- Required: activity type and duration. Optional: distance, incline, speed, resistance/level, average heart rate, effort, notes.
- Use structured units and derive pace or average speed only where both distance and duration exist. Avoid treating machine levels as equivalent across machines.
- Show cardio minutes and distance separately by type, with recent performance and history. Running analytics include distance, duration, average pace, longest recorded run, and weekly mileage; treadmill incline and speed are optional. No automatic GPS or health wearable integration in V1.

### 3.5 History
- Month calendar with workout and cardio indicators; distinguish rest/no logged activity.
- Tap a date to list sessions; open session details including sets, notes, cardio, duration and records.
- Search/filter by date, exercise and workout type. Edit or delete past sessions with confirmation; recalculate affected analytics.

### 3.6 Progress
- Weekly/monthly workout count and cardio minutes.
- Exercise detail: recent workouts, heaviest completed working-set weight, most reps at a weight, and volume trend.
- Optional estimated 1RM using a documented formula for appropriate loaded working sets only (1 rep = actual load; 2–10 reps use Epley estimate). Label as estimate, never a prescription.
- Weekly volume = sum(weight × reps) for completed eligible working sets; no fabricated bodyweight load. Define dumbbell load convention consistently in UI. Keep different units normalized and do not compare different exercise variants as identical.
- PRs are derived from complete historical records (including edits and deletes); exclude warm-ups from default work-set analytics. Show first recorded lift as a baseline.
- Charts include accessible labels, time range controls and empty states.
- Muscle-group statistics: weekly completed working sets, frequency (distinct days trained), and volume by primary muscle; secondary muscles may be shown separately as indirect involvement. Label attribution and avoid double-counted whole-body totals. Keep supersets and drop segments distinguishable.
- Strength goals: choose exercise, target load and reps (optional date), display current comparable best and progress; goal editing and archiving do not change history.
- Automatic progressive overload suggestions: optional, deterministic and explainable. Compare recent completed comparable working sets against user-defined target reps and RPE. When consistently meeting targets with effort below the user's selected ceiling, offer the smallest configured load increment or an extra rep within target range; otherwise suggest repeating the last target or no change. Suppress suggestions with insufficient history, incompatible modes or flagged discomfort/recovery; never auto-increase targets, prescribe rehabilitation, or override user choice.

### 3.7 Body measurements, photos and recovery
- Optional measurements: date, body weight, arms, chest, waist, hips, thighs, custom measurement name, units, notes. Provide neutral trend charts and no body-weight targets or appearance judgments.
- Progress photos: local-only date-tagged image entries with optional front/side/back labels; side-by-side comparison, delete/export controls, no AI analysis, no external uploads. Compress copies on-device to limit storage; retain image quality sufficient for comparison. Backups containing photos must clearly warn that files are private; include photos in complete backup. Do not automatically cache private images in public assets.
- Optional recovery check-in: energy, sleep quality, soreness (1–5 or descriptive), affected muscle groups and notes; use neutral weekly summaries. No medical diagnosis or treatment recommendations. Permit skipping all body/recovery fields.

### 3.8 Settings, backup and offline behavior
- Configurable unit preferences, workout frequency goal, default rest timer and goal presets, theme and optional name.
- IndexedDB with versioned migrations; validate writes and surface errors rather than silently losing records.
- Export all records (including exercise IDs, preferences and templates) to versioned JSON. CSV export for sessions, sets, cardio, measurements, goals and recovery (excluding image bytes). Import validates schema, previews counts, and asks before merge or replacement; avoid duplicate IDs on repeat imports.
- Show a backup reminder, backup status and clear warning that clearing website data, device loss or moving domains can destroy local records. Sync is not included in V1.
- Installable PWA with manifest/icons, service worker, offline shell and safe update handling. App should recover the active session after reload or termination. Keep hosting origin and path stable across updates.
- No user tracking, advertising, or automatic transfer of workout records.

## 4. Version 1 navigation
- Home: weekly activity and start/resume session.
- Workout: active session and templates.
- History: calendar and searchable sessions.
- Progress: exercise detail, PRs, muscle-group stats, goals, cardio/running trends and body progress.
- Settings: preferences, exercise management, import/export.
Use dark-first visual design, bright accents, readable contrast, large controls, and an original, modern athletic layout. No decorative filler; prioritize fast logging. See proposed design system in section 10.

## 5. Data model (proposed)
- Exercise: id, name, equipment, primaryMuscle, secondaryMuscles, mode, archived, createdAt.
- Routine: id, name, ordered routine items with exerciseId, targetSets, repRange, restSeconds, trainingGoal?, notes.
- Workout: id, localDate, name, state (draft/completed), routineId?, startedAt, finishedAt?, notes?, sessionEffort?.
- WorkoutExercise: id, workoutId, exerciseId, sortOrder, notes?, supersetGroupId?.
- Set: id, workoutExerciseId, sortOrder, load?, unit?, reps?, durationSeconds?, assistance?, rpe?, type, dropGroupId?, segmentIndex?, completed, completedAt?.
- Cardio: id, workoutId?, localDate, type, durationSeconds, distance?, distanceUnit?, speed?, incline?, level?, heartRate?, effort?, notes?.
- Measurement: id, localDate, kind, value, unit, notes?.
- ProgressPhoto: id, localDate, view?, mimeType, imageBlob, notes?.
- Recovery: id, localDate, energy?, sleepQuality?, soreness?, muscleGroups?, notes?.
- StrengthGoal: id, exerciseId, targetLoad, unit, targetReps, targetDate?, archived.
- Settings: schemaVersion, units, theme, weeklyGoal (5), restSeconds, goalRestPresets, progressionIncrement, rpeCeiling, backupTimestamp.
- All IDs stable; preserve local workout date alongside time stamps. Exercise history uses IDs rather than display names.

## 6. Technology and deployment
Proposed stack: React + TypeScript + Vite, Tailwind CSS, IndexedDB (via a small typed wrapper such as Dexie), Recharts, a Vite PWA integration, and unit/integration tests. Store code in GitHub; deploy to static HTTPS hosting such as GitHub Pages with correct project base path. Use Codex in VS Code under the user's existing ChatGPT account. Never commit exported workouts to a public repository. No AI API required.

A public GitHub repository exposes code, not the private device database. App URLs may be visited by others but their browser storage is separate. For password-protected web access or cross-device syncing, revisit deployment architecture before building that feature. Free tiers may change. No App Store distribution or native Apple Health/Watch integration promised in V1.

## 7. Definition of done
- Starting and completing a sample workout persists correctly after closing and reopening.
- Draft resumes after interruption without duplicate or lost sets.
- Same exercise history shows correct previous comparable working sets.
- Timed, bodyweight, assisted and weighted exercises do not distort volume calculations.
- Add/edit/delete workouts and past sets recalculate records and totals accurately.
- Cardio supports separate and combined sessions; pace calculations handle units and missing fields.
- Calendar and reporting correctly reflect the user's local dates.
- App can install and load offline after initial caching; interrupted writes and rest timers behave predictably.
- JSON round-trip restores all records with validation; repeat imports do not duplicate records.
- CSV opens in spreadsheet software. No secrets or personal records appear in deployed source.
- Touch controls, keyboard entry, contrast and layout work on an actual iPhone.
- Timer remains accurate after backgrounding, goal presets and per-exercise overrides work, and superset completion starts timer at configured round boundary.
- Muscle counts and frequency are derived from logged working sets; grouped drops contribute only once per segment; suggestions never silently change targets.
- Measurements, recovery and photo records survive reload and full backup/restore; private photos never leave device except explicit export. Test quota errors and backup sizes.
- Working build passes tests and has README setup, local development, deployment and backup instructions.

## 8. Implementation milestones
All requested features are in the product scope, delivered in testable increments:
1. Foundation: navigation, local database and migrations, workout/routine CRUD, ready-to-log five-day split, RPE, rest timer, draft recovery and backups.
2. Analytics: workout calendar, PRs, strength goals, running/cardio stats, muscle-group statistics, superset/drop-set support and rule-based progression.
3. Personal tracking: body measurements, progress photos, recovery, complete backup and restore including media, and final mobile/offline QA.
Do not publish as complete until all three milestones pass the acceptance tests. Future possibilities outside this scope: cloud sync, native watch/Health integration, dedicated HYROX workouts, GPS.

## 9. Confirmed preferences and remaining reversible defaults
- Split: Push, Pull, Legs, Upper, Lower; flexible schedule; weekly strength goal 5.
- Dark modern athletic interface with bright, easily readable visual accents.
- Difficulty: optional 1–10 RPE, individual sets and session.
- Data: on-phone only, exportable backups, no subscription or AI API.
- Requested extras: running/cardio analytics, body measurements/photos, muscle stats, recovery/soreness, strength goals, supersets/drop sets, automatic progressive overload suggestions, goal-based adjustable rest timer.
- Proposed defaults pending feedback: working name FORGE, lime as primary accent, pounds/miles, dumbbell load entered per dumbbell and clearly labeled (volume counts both when both are used). Allow unit and exercise-specific load conventions in settings; changes must not rewrite historical data.

## 10. Proposed visual design and screen specification
### Design tokens
Background #0B0D12; elevated surfaces #151923 and #1C2230; border #30384A; primary text #F4F7FC; muted text #ADB7C8. Primary action #C8FA55 (acid lime), strength #A98BFF (violet), cardio #43DDE0 (cyan), recovery #FFAE70 (orange). Use bright accents sparingly for meaningful actions/data; never rely only on color. Dark text on lime buttons. Use a system sans-serif or locally bundled open font, tabular numerals, bold compact headings, rounded 16–20 px cards, 8 px spacing system, comfortable 44 px touch targets, safe-area-aware fixed bottom navigation. No unnecessary badges or banners.
### Five primary screens
- Home: weekly goal (e.g., 3 of 5), seven-day summary, five-day split with current routine (not calendar-enforced), primary Start/Resume Workout, recent activity and cardio summary. Empty states replace sample data in production.
- Workout: compact header with elapsed time and Finish, exercise title and previous sets; editable rows for load/reps/RPE, completion checkboxes, Add Set, a sticky rest timer, Add Exercise, optional cardio. On smaller widths keep RPE as per-set expansion if needed. Routine editing and exercise search accessible here.
- History: monthly calendar with clearly labeled strength/cardio/rest indicators, day details, edit/delete and search.
- Progress: segmented Strength / Cardio / Body / Recovery views, metric cards and charts, muscle-group bar summary, personal records and strength goals; photo comparison is user-initiated. No invalid mixed-unit graphs.
- Settings: workout defaults, units, rest presets, backup/restore, exercise management, local privacy information.
### Interaction priorities
Primary flow: Home → start Push/Pull/Legs/Upper/Lower → review prior targets → log and complete set → timer → next set → finish → summary → progress. Main actions require minimal taps. No accidental deletion, no mandatory body data, and no fictional workout data added in the actual app.

