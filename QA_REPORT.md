# FORGE · Phase 8 QA report

**December 29, 2026 · Local production build passed · Physical iPhone acceptance pending**

Phase 7 checkpoint `801ad0c` precedes the changes under test. No application was published. All browser writes used synthetic data in isolated Edge profiles. No private workout database, personal photo or backup was used.

## GitHub Pages preparation

The deployment check supersedes the Phase 8 path and bundle filenames below. The production build and preview now use /forge/ and the development server uses /. Edge passed the full suite at /forge/, including all five tabs, the logo, linked icons, PWA scope, an offline restart and a waiting worker update. A clean local install from the npm cache built successfully. The artifact check approved 17 files and rejected an extra JSON file in a temporary build. Workflow YAML and the build, upload and deploy job configuration were checked locally. A GitHub-hosted Actions run, HTTPS site and physical iPhone remain unverified.

Before the deployment commit, all seven existing commits and 96 historical file blobs were inventoried. The only historical binary assets were three inspected FORGE logo icons. Credential and personal-data pattern searches and review of the current sources and generated artifact found no private records, exported backups or keys. Tests contain synthetic examples. The project is unpublished.

## Scope and method

Reviewed Gym_Tracker_PRD.md, README.md, the implemented changes through Phase 7, React views, storage and analytics modules, CSS, build configuration, offline worker, production assets and tests. The PRD's numbered milestones differ from the development phases. The checks below follow the product requirements and subsequent feature requests.

Windows, Node 26.15.1, npm 11.21.3, Playwright and installed Microsoft Edge 159.0.4402.78. The test servers listened on loopback. The PWA run used America/Chicago and a temporary persistent profile. Other suites used separate temporary browser contexts.

| Check | Result |
|---|---|
| `npm.cmd run build` | Passed TypeScript, Vite production bundling and worker generation. Total output 836,745 bytes. The main JS bundle was 144.81 kB gzip. |
| `npm.cmd test` | Passed calculation, PWA, backup, personal, cardio, migration, workout, timer and program suites. |
| `npm.cmd test -- --readiness` | Focused path for calculation and production PWA checks, also included in the full run. Build first. |
| `npm.cmd ls --depth=0` | Direct dependencies resolved. Runtime packages cover React, local fonts, Dexie, React bindings and icons. No unused direct package identified. |
| `git diff --check` | Passed. Git reported Windows line-ending conversion notices. |

## Functional results

| Area | Verified in local tests |
|---|---|
| Home and workout | Start from a split or empty session, browse and search, add, reorder, replace and remove exercises, enter and check sets, finish, discard, reopen and copy unchecked targets. Catalog check found 216 distinct IDs. Weekly goal persisted after restart. |
| Effort | Completed workouts with no RPE. A separate case saved session RPE 7.5 with blank set RPE, resumed offline and verified the rating in History. No effort is inferred. |
| Templates | Created, copied, reordered, edited and deleted days. Switched among all three programs, retained independent custom names and checked historical names. Saved a workout as a routine. Archived and restored a custom exercise. |
| Timers and grouped sets | Verified per-exercise override, preset, disabled auto-start, manual start, pause, adjustment, restart, skip, elapsed time after reload and superset round boundary. A three-segment drop plus push-ups produced two working sets and 1,380 lb volume. |
| History | Checked previous and next month, selected date, mixed-day markers, opening linked cardio and strength, search across dates, and a February 29, 2024 session after restart. |
| Strength | Verified lb/kg conversion, paired dumbbells, warm-up and draft exclusions, timed, bodyweight and assisted cases, drop group attribution, distinct muscle days, Epley calculation, favorites, chart selection and long-history paging. Tested workout-count mode with monthly buckets. |
| Records, goals and progression | Tested baselines and weight and rep records, edits removing a PR, removal of qualifying sets after deletion, goal creation, edit, archive, restore and reload. Tested two-session suggestions, insufficient history, optional effort ceiling, missing RPE and discomfort suppression. |
| Cardio | Standalone and linked sessions, custom activities, activity-specific inputs, filters, duration, weighted aggregate run pace, distance conversion, fastest and longest run calculations, edits, deletion and parent deletion. Walking and cycling were excluded from running calculations. |
| Body and recovery | Tested weight and length conversions, custom measurements, edits and deletion, weekly averages, duplicate day rejection, partial ratings and muscle selections. Synthetic image files tested both input paths, JPEG resizing, reload, two-photo comparison, labels, export, deletion and a simulated quota failure with retry. |
| Data and storage | Compared all 11 stores and photo bytes before and after a complete restore. Tested preview, cancellation, repeated merge, local conflict priority, replacement, older backup compatibility, malformed and newer files, invalid relationships, transaction abort and quota failure. Failed operations retained destination records. |
| CSV | Downloaded six exports. Checked UTF-8 BOM, CRLF, quoting, embedded newline, formula-like text, conversions, drafts and exclusion of photo bytes. No native spreadsheet application was launched. |
| Database upgrades | Tested versions 1, 2 and 3 upgrading to 4. Existing sessions, draft, preferences and timer defaults were retained. Checked v3 goal, cardio, body, recovery and blob contents. Opened Progress on sparse legacy snapshots and generated backups from the v1 and v2 fixtures. The v3 fixture's placeholder blob tests byte retention only. Valid JPEG restore is tested separately. |

Tests cover representative workflows. They do not prove every possible record or failure combination.

## Mobile and design

The primary layout used 402 × 874 CSS pixels at 3× with touch and mobile viewport emulation, based on the [iPhone 17 Pro screen reference](https://www.wishkit.io/free-tools/iphone-screen-sizes). Edge does not reproduce Safari's browser chrome, safe-area values, native keyboard or device behavior.

- Checked all five navigation tabs and four Progress sections at 320, 360, 375, 390, 402 and 430 CSS pixels. Other suites include desktop width 1280. Checked document and control widths, intentional chart scrolling, and set field and completion button dimensions.
- Inspected rendered Home, active workout and a reduced-height cardio dialog. With a 402 × 382 viewport, the notes field and save action remained reachable. This simulates lost space only.
- Preserved the logo, plate artwork, local typefaces, dark cards and existing accent colors. Adjusted narrow layouts, sticky controls, wrapping, input sizing, keyboard handling and safe-area spacing. Removed inactive button semantics from browse-only library rows. Kept strength logging ahead of optional cardio.
- The calendar intentionally fits seven columns. At the narrowest widths, individual dates are narrower than 44 CSS pixels. Verify tap accuracy on hardware.

## Performance, privacy and integrity

- Draft reads use the state index independently of completed history. The summary reuses calculated records. Calendar rows are grouped by date once per render. Charts render at most 60 points per page. Library rows allow deferred rendering and photo decoding is asynchronous, with thumbnails lazy and opened photos eager.
- A separate Node calculation check ran 1,000 synthetic workouts with 20,000 sets three times. The measured runs were 33, 32 and 19 ms and returned the expected 10,000,000 kg total and five baselines. These timings exclude storage and rendering and are not iPhone benchmarks.
- Reviewed source requests, dependencies and credential patterns. No tracking SDK, hard-coded credential or upload endpoint was found. The production content policy restricts script and network sources to the app origin. The readiness test checked page requests against its local path and method. The photo suite checked for external requests and POSTs. This was not a formal security audit or packet capture.
- Backups contain unencrypted personal data. Site data is accessible to scripts on the same origin. Use a dedicated origin and keep downloaded backups secure. Large JSON backups need memory for encoded images. Quota errors and aborts were simulated, not caused by exhausting a device.

## Offline and update results

Served the actual build under `/training/forge/`. Verified relative start URL, scope, standalone display, worker registration, decoded 180, 192 and 512 pixel icons, and cache contents against the built files. The production worker version also changes when its code changes.

Closed the browser process with a saved draft, restarted with networking disabled, resumed, and completed the workout. Simulated consecutive worker versions. Verified that the new version waited with the old client open, then activated after closure. Checked old-cache cleanup, workout history and preferences. This exercise used a local server and a version change, not a live HTTPS deployment.

## Physical-device acceptance and remaining items

Use isolated data on an iPhone 17 Pro before release. No hosting or publishing was performed in this phase.

1. In Safari and an installed Home Screen copy, verify branding, launch, safe areas, landscape rotation, Dynamic Island clearance, larger text, touch accuracy and VoiceOver.
2. Exercise native number, decimal and date inputs, keyboard dismissal, sticky controls, long forms and dialogs with the keyboard open.
3. Test interrupted drafts, forced termination, airplane mode, device sleep, timer recovery, vibration availability and updates across old and new tabs. Background notifications are not guaranteed.
4. Verify camera permissions, HEIC decoding, large photo collections, Files downloads, backup import and storage pressure. Verify CSV files in Excel and Google Sheets.
5. Before deployment, verify TLS, MIME types, revalidation of the worker and HTML, correct static subdirectory paths and cache transitions on the intended host.
6. Optional profile name and theme selection remain open PRD preferences. The approved dark theme remains fixed. There is no automatic cloud backup or background reminder delivery.
