# FORGE

FORGE is an iPhone-first fitness tracker built with React, TypeScript, Vite, Tailwind CSS and Dexie. It stores records locally in IndexedDB without accounts or cloud sync.

## Development status

As of December 29, 2026, Phase 8 local QA and polish are in place. The GitHub Pages build targets the project path `/forge/`. Publishing is pending. See the [QA report and device checklist](QA_REPORT.md) for verified flows and remaining gaps. The full V1 acceptance criteria are in [Gym_Tracker_PRD.md](Gym_Tracker_PRD.md).

**Data warning** — FORGE backups contain private, unencrypted data including photos. Generate a backup in Settings and verify that the file is saved. Clearing site data, changing origins or losing the device can make records unavailable. A Git checkpoint preserves the source code only. Keep a separate copy of important training records outside the repository.

## Completed features

- Mobile dashboard with weekly goals, activity indicators, recent workouts, five navigation tabs and an offline app shell. Set your weekly strength goal in Settings.
- Searchable exercise library, custom exercises, editable training programs, optional muscle selections and reusable templates.
- Recoverable workout drafts, previous performance, optional set RPE and session RPE under Session details, supersets, drop sets, adjustable rest timers and workout summaries.
- Monthly History calendar, session search, confirmed strength workout edits and deletion, cardio review and weekly primary-muscle set totals.
- Standalone and workout-linked cardio, activity-specific fields, editable history, weekly and monthly charts, mixed-unit running pace and distance trends.
- Strength dashboard, exercise charts, personal records, weekly muscle distribution, goals, favorites and optional progression suggestions.
- Neutral body measurement trends, local photo comparison and export, optional daily recovery check-ins and weekly averages.
- Versioned JSON backup with photo bytes, validated merge and replacement, six CSV exports and optional in-app reminders.
- Versioned database upgrades and automated Edge tests for migration, offline recovery, logging, timers, program changes and responsive layouts.

## Remaining V1 work

- Physical-device verification of combined workouts, cardio dialogs and charts.
- Physical-device camera, download, file selection and large media backup verification.
- Optional profile name and alternate theme preferences remain open. The approved dark design is the only theme. Physical iPhone testing is still pending.

## Recommended next steps

1. Generate a full backup and verify a restore in a separate browser profile before relying on FORGE as the sole workout log.
2. Verify installation, offline launches, keyboard layout, interrupted drafts and timer recovery on an iPhone in Safari and from the Home Screen.
3. Verify mixed sessions and unit conversion against real-world training on iPhone.
4. Verify large media backups, available storage and spreadsheet import on your devices.

## Windows development

Use Node 26 and npm.cmd. Run `npm.cmd ci` then `npm.cmd run dev`. Open the printed localhost URL. Development does not install a service worker.

## Production check

Run `npm.cmd run build`, `npm.cmd run check:pages` and `npm.cmd test` in order. The test uses installed Microsoft Edge with a temporary isolated profile and a local server. Use `npm.cmd run preview` for manual testing at the printed URL ending in `/forge/`. Development stays at `/`. Reload once the service worker controls the page to verify offline use. Updates activate after old tabs close. Run `npm.cmd test -- --readiness` after building to run the calculation and nested-path readiness checks separately. The readiness test uses a temporary browser profile, a loopback server and a simulated service worker upgrade.

## GitHub Pages deployment

The free plan uses a **public** GitHub repository named `forge`. The entire pushed source tree and its commit history will be public. GitHub Pages receives only the generated `dist/` artifact. The app needs no secrets, account or backend. See [GitHub's custom Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

### First publication

Perform these steps only when ready to publish. The first push makes source and history public and can trigger deployment.

1. Save a full private backup from any existing installation. Keep backups, personal photos, exported CSVs and credentials outside the repository. Review `git status`, `git log --all --stat` and the production checks above.
2. Create an empty public repository named `forge` on GitHub. Skip the initial README, license and .gitignore. Enable GitHub Actions and choose **Settings > Pages > Build and deployment > Source > GitHub Actions**. If this setting is unavailable until the first push, select it immediately afterward.
3. From this repository on branch `master`, substitute your GitHub owner for `OWNER` and run these commands once. If an origin already exists, verify it with `git remote -v` first.

```sh
git remote add origin https://github.com/OWNER/forge.git
git push -u origin master
```

4. Check **Actions > Deploy FORGE to GitHub Pages**. The workflow runs on the default branch when it is `master` or `main`. If the first run preceded Pages setup, use **Run workflow** on the default branch after enabling Pages.
5. Open `https://OWNER.github.io/forge/` with the trailing slash. Verify the icons, navigation, a reload, and an offline start after the first successful online load. Only the hosted deployment can confirm GitHub permissions, TLS and live caching.

### Updating the site

Use Node 26, install from the lockfile with `npm.cmd ci`, then run the production checks above on Windows with Edge. Review the diff and stage only intended paths. Check `git diff --cached` and `git status`, commit, then run `git push` when the update is ready. Do not commit dist. The workflow uses Node 26, runs npm ci and the production build, checks the artifact, and publishes it. The full Edge suite runs locally. For a rollback, revert the affected commit on the default branch, verify it and push the revert. A deployment rollback cannot recover deleted browser data.

The workflow uploads only files accepted by `scripts/check-pages.mjs`. New icons or asset types require review and an explicit update to that check. Vite copies public files into the build even if Git ignores them. Never put personal data in public or source code. Keep the repository name, production base, test URLs and manifest scope aligned if the site ever moves.

### iPhone and local storage

IndexedDB stays on the browser origin. A new Pages origin starts with separate storage. To transfer data, download a private backup on the original installation, open the intended installation, then review **Settings > Data and storage > Choose backup**. Choose replacement only after protecting any existing records. Other sites under the same `OWNER.github.io` hostname share its origin and can access its browser storage. Use an owner or custom domain dedicated to trusted code.

In Safari, open the HTTPS site, tap Share and Add to Home Screen, then open the installed app online before testing in airplane mode. Close old tabs and reopen the app to activate a waiting update. Keep a stable origin across updates. See the [device checklist](QA_REPORT.md) for remaining hardware checks.

## Data

IndexedDB starts with empty routine templates. Weeks start Monday. Starting a workout creates a single draft. Choose the split or start empty in Workout. Add exercises, enter sets and check each completed row. Finish keeps checked sets. History edits are applied only on confirmed save. Standalone cardio remains independent of strength workouts.

The installed catalog has 216 exercises. Custom exercises live in IndexedDB. Archive a custom exercise from its editor. Use Show archived exercises in the library to restore it. Each workout stores its ordered exercises and sets as one document, including an exercise snapshot and stable IDs. Renaming a custom exercise preserves earlier labels. Previous targets are copied unchecked. A revision check prevents silent overwrites by stale tabs.

Set units are stored individually. Change the display and new-set default in Settings. Volume sums completed weighted working sets, failure sets and drop segments in the display unit using 1 lb = 0.45359237 kg. Enter weight per dumbbell. Two-dumbbell movements count both per rep. For alternating single-arm movements use a single-dumbbell custom exercise and total reps. Assistance is recorded separately.

## Data and storage

In Settings, open Data and storage. Download backup takes a consistent local snapshot across all eleven IndexedDB stores. It includes drafts and timers, completed sessions, set segments, custom exercises, every program and routine, goals, standalone and attached cardio, measurements, check-ins, settings, and the exact stored photo bytes. The built-in exercise catalog ships with FORGE. Historical exercise snapshots keep their recorded names and equipment.

The file is **private and unencrypted**. Keep it in a secure location outside browser storage. Verify the download in Files or Downloads. The last-generated timestamp records file creation, not confirmation that the browser kept it. Use Save generated copy again if the first download did not start. Reminders default to off and can appear on Home every 7, 14 or 30 days while using the app. No background notification or network transfer is involved.

Before restoring, close other FORGE tabs and save a current backup. Choose backup validates the file and decodes its photos locally before displaying counts. Cancel leaves the database unchanged.

- **Merge** adds records with missing IDs. Local records take priority for matching IDs, settings, an existing draft and same-date check-ins. Edited preset routine IDs can already exist on a fresh installation. Choose replacement for an exact copy. Incompatible relationships stop the import.
- **Replace everything** requires a separate confirmation. It replaces every store, including settings, photos and drafts. Clearing and writing are one transaction. A rejected write or aborted transaction rolls back the entire restore. Successful replacement has no automatic undo.
- The current JSON format is FORGE version 2, database schema 4. It records creation time, table counts and retired routine IDs, and stores each photo with MIME type, byte length and base64. The compatibility reader accepts version 1 with database schema 3 or 4, the same tables and photo data URLs. Schema 4 adds indexes. Other formats and newer versions are rejected. Validation checks structure and relationships but cannot authenticate the source of a file. Import only trusted backups.
- Large collections require memory for JSON, encoded photos and decoded images. Base64 adds roughly one third to image size. Use a device with adequate memory and storage. No backup is sent to a server.

CSV export creates one table per download. Choose workouts, individual sets, cardio, measurements, goals or recovery. Drafts are labeled. Exports use UTF-8 with BOM, quoted comma-separated fields, CRLF rows, local calendar dates and ISO UTC timestamps. Formula-like text is prefixed with an apostrophe. Weights and distances use Settings units. Lengths use inches with pounds and centimeters with kilograms. CSV files omit photo bytes and cannot restore the database.

## Body and recovery

Progress opens Strength, Cardio, Body or Recovery. On Body, log a dated weight, circumference or custom measurement. Select the measurement and chart unit to review its history. The chart converts pounds and kilograms or inches and centimeters (1 inch = 2.54 cm). History retains original values and units. Tap an entry to edit or delete it.

Add photo accepts a local file or requests the device camera where available. The browser decodes the image, limits its long edge to 1920 pixels and encodes a JPEG at quality 0.86. FORGE stores only the compressed copy in IndexedDB. Photos are never uploaded, analyzed or added to the offline app cache. This is local storage, not a locked vault. Anyone with access to this browser profile may see the photos. Tap a photo to edit the view label, notes or date, export its compressed copy or delete it. Select Compare on two photos to see them together, earlier date first. Exported files are private and must be managed separately.

Use Daily check-in on Home or open Recovery. Entries are optional and limited to one per local date. Each rating can be skipped. A higher soreness number means more soreness. Weekly charts start Monday and average each metric only over days when it was rated. No score changes training targets.

IndexedDB version 4 adds indexes to the existing measurements and photos stores. Personal records use stable IDs, local dates, optional notes, creation timestamps and revision checks. Photos include a MIME type and binary Blob. Full backups encode photo bytes as base64 in the JSON file. Clearing browser storage can permanently remove these records.

## Cardio and running

Use Log cardio on Home, Workout or Progress for a standalone session. Use Add cardio while logging or editing strength to attach a session. Enter minutes, seconds or both. Distance and other measurements are optional. Change display units in Settings. Each session retains the unit entered. A mile equals 1.609344 km. Speed entered on a machine is separate from the calculated average.

Draft cardio stays in the draft until Finish. Completed cardio uses the existing IndexedDB cardio store. Linked sessions share their parent workout date. Saving or deleting the parent updates its linked rows in the same transaction. Open cyan History entries to review, edit or delete individual sessions. Removing cardio alone keeps the strength workout.

Progress offers Strength and Cardio. Cardio shows duration and frequency by week or month, plus distance by activity. Outdoor runs and treadmill sessions explicitly marked Run qualify for running metrics when they have positive time and distance with a known unit. Older unspecified treadmill logs still count toward cardio totals. Running pace divides summed eligible seconds by summed distance. Fastest average full-session paces are reported separately for outdoor and treadmill runs across recorded distances. No GPS splits or inferred distances are used.

## Strength analytics

Progress uses completed sessions with valid non-warm-up sets. The dashboard and exercise charts cover the last 7, 30, 90 or 365 local dates including today, or all history through today. Weekly and monthly bars only include dates within the filter, so boundary periods can be partial. Consistency counts weeks meeting the configured workout goal, including inactive weeks in the denominator. Average duration excludes sessions without a finish time. Tap bars for exact values and swipe across charts. Use Earlier and Later for histories longer than 60 points. Strength overview switches between volume and workout counts.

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
