# FORGE

FORGE is an iPhone-first fitness tracker built with React, TypeScript, Vite, Tailwind CSS and Dexie. It stores records locally in IndexedDB without accounts or cloud sync.

## Development status

As of December 29, 2026, the first five development phases including strength and cardio analytics are implemented. This is a development preview. The full V1 acceptance criteria are in [Gym_Tracker_PRD.md](Gym_Tracker_PRD.md).

**Data warning** — Backup and export are pending. Clearing site data, changing origins or losing the device can make records unavailable. A Git checkpoint preserves the source code only. Keep a separate copy of important training records outside the repository.

## Completed features

- Mobile dashboard with weekly goals, activity indicators, recent workouts, five navigation tabs and an offline app shell.
- Searchable exercise library, custom exercises, editable training programs, optional muscle selections and reusable templates.
- Recoverable workout drafts, previous performance, optional RPE, supersets, drop sets, adjustable rest timers and workout summaries.
- Monthly History calendar, session search, confirmed strength workout edits and deletion, cardio review and weekly primary-muscle set totals.
- Standalone and workout-linked cardio, activity-specific fields, editable history, weekly and monthly charts, mixed-unit running pace and distance trends.
- Strength dashboard, exercise charts, personal records, weekly muscle distribution, goals, favorites and optional progression suggestions.
- Versioned database upgrades and automated Edge tests for migration, offline recovery, logging, timers, program changes and responsive layouts.

## Remaining V1 work

- Versioned JSON backup and restore, CSV exports, import validation and backup reminders.
- Physical-device verification of combined workouts, cardio dialogs and charts.
- Body measurements, private progress photos, recovery check-ins and media backups.
- Remaining preferences and logging options, including weekly goal editing and session-level effort. Physical iPhone testing is still pending.

## Recommended next steps

1. Implement backup and restore first. Test round trips, duplicate imports and invalid files against isolated data before relying on FORGE as the sole workout log.
2. Verify installation, offline launches, keyboard layout, interrupted drafts and timer recovery on an iPhone in Safari and from the Home Screen.
3. Verify mixed sessions and unit conversion against real-world training on iPhone.
4. Add optional personal tracking and extend backups to cover private media before final V1 testing.

## Windows development

Use Node 26 and npm.cmd. Run `npm.cmd ci` then `npm.cmd run dev`. Open the printed localhost URL. Development does not install a service worker.

## Production check

Run `npm.cmd run build` then `npm.cmd test`. The test uses installed Microsoft Edge with a temporary isolated profile and a local server. Use `npm.cmd run preview` for manual testing. Reload once the service worker controls the page to verify offline use. Updates activate after old tabs close.

## iPhone

Serve the contents of dist from a stable HTTPS directory. Keep the same origin and path between releases. Open the URL in Safari, tap Share and Add to Home Screen, then open the installed app online before testing in airplane mode. Localhost on a PC is separate from the iPhone installation.

## Data

IndexedDB starts with empty routine templates. Weeks start Monday. Starting a workout creates a single draft. Choose the split or start empty in Workout. Add exercises, enter sets and check each completed row. Finish keeps checked sets. History edits are applied only on confirmed save. Standalone cardio remains independent of strength workouts.

The installed catalog has 216 exercises. Custom exercises live in IndexedDB. Each workout stores its ordered exercises and sets as one document, including an exercise snapshot and stable IDs. Renaming a custom exercise preserves earlier labels. Previous targets are copied unchecked. A revision check prevents silent overwrites by stale tabs.

Set units are stored individually. Change the display and new-set default in Settings. Volume sums completed weighted working sets, failure sets and drop segments in the display unit using 1 lb = 0.45359237 kg. Enter weight per dumbbell. Two-dumbbell movements count both per rep. For alternating single-arm movements use a single-dumbbell custom exercise and total reps. Assistance is recorded separately.

## Cardio and running

Use Log cardio on Home, Workout or Progress for a standalone session. Use Add cardio while logging or editing strength to attach a session. Enter minutes, seconds or both. Distance and other measurements are optional. Change display units in Settings. Each session retains the unit entered. A mile equals 1.609344 km. Speed entered on a machine is separate from the calculated average.

Draft cardio stays in the draft until Finish. Completed cardio uses the existing IndexedDB cardio store. Linked sessions share their parent workout date. Saving or deleting the parent updates its linked rows in the same transaction. Open cyan History entries to review, edit or delete individual sessions. Removing cardio alone keeps the strength workout.

Progress offers Strength and Cardio. Cardio shows duration and frequency by week or month, plus distance by activity. Outdoor runs and treadmill sessions explicitly marked Run qualify for running metrics when they have positive time and distance with a known unit. Older unspecified treadmill logs still count toward cardio totals. Running pace divides summed eligible seconds by summed distance. Fastest average full-session paces are reported separately for outdoor and treadmill runs across recorded distances. No GPS splits or inferred distances are used.

## Strength analytics

Progress uses completed sessions with valid non-warm-up sets. The dashboard and exercise charts cover the last 7, 30, 90 or 365 local dates including today, or all history through today. Weekly and monthly bars only include dates within the filter, so boundary periods can be partial. Consistency counts weeks meeting the configured workout goal, including inactive weeks in the denominator. Average duration excludes sessions without a finish time. Tap bars for exact values and swipe across long charts.

Muscle distribution has its own Monday-based week selector. Superset exercises count separately. Each drop group contributes one set and uses its first completed working segment for performance comparisons. All eligible segments count toward weighted volume. Primary muscles receive the volume and sets. Secondary involvement is a separate indirect count. Frequency counts distinct local training dates.

Exercise IDs, equipment, mode and paired status separate variants. The first session establishes baselines. Later sessions can earn one heaviest-weight PR and rep PRs for beating earlier bests at matching loads or assistance. Bodyweight uses reps alone. Timed exercises use seconds. Records recalculate from history after edits and deletions. The optional estimated 1RM chart uses actual load for one rep and Epley (load times (1 + reps / 30)) for 2 through 10 reps. It excludes drop sets and unloaded exercises.

Goals compare the all-time heaviest set meeting at least the target reps with the target weight, capped at 100%. No qualifying set scores zero. Archiving retains the goal. Favorites, suggestions and goals use the existing local settings and goals stores.

Enable progression separately for each weighted exercise. Set a rep threshold and the smallest available weight increment per implement. Both latest sessions must have equal numbers of regular working sets at one matching load and every set must meet the threshold. A configured RPE ceiling requires every RPE to be present and below it. Without a ceiling RPE is ignored. Flag discomfort to pause all suggestions until manually resumed. Suggestions never write workout targets.

## Routines and logging

Choose a training program on Workout. Existing days stay in Original Split. Muscle Group Split and Arnold Split each start with independent editable days and empty exercise lists. Switching programs selects its first day. Use My routines to rename, duplicate, reorder or create days. Keep at least one day per program.

Optional muscle selections suggest a slash-separated name. You can override it or use the suggested name later. History retains the session name at logging time. Weekly muscle totals in Progress use completed non-warm-up sets and the primary muscle recorded on each exercise. Each drop group counts once. Start creates a separate draft with unchecked targets. Save as routine is available on the completed summary. Ranges for timed exercises are in seconds.

Open an exercise’s options to set rest seconds or group it with another exercise. Each set position is one round. A weighted drop set starts with two segments. Add segments before completing the last one. Each checked segment contributes volume once. The group counts as one set. Copy targets preserves the segment structure and clears completion and effort.

Settings controls automatic rest, full-round waiting, vibration and editable presets. The last exercise completed in a round supplies its rest time. Rest deadlines and paused time are stored with the local draft. Locked-screen and background alerts are unreliable on iOS. Vibration depends on browser support.

History shows the selected month. Pick a day or use All dates to search across months. IndexedDB version 3 assigns existing routines to the original program and adds the two presets without rewriting workouts.
