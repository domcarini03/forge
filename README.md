# FORGE

Phase two of a local-only fitness PWA. See Gym_Tracker_PRD.md for the complete roadmap.

## Windows development

Use Node 26 and npm.cmd. Run `npm.cmd ci` then `npm.cmd run dev`. Open the printed localhost URL. Development does not install a service worker.

## Production check

Run `npm.cmd run build` then `npm.cmd test`. The test uses installed Microsoft Edge with a temporary isolated profile and a local server. Use `npm.cmd run preview` for manual testing. Reload once the service worker controls the page to verify offline use. Updates activate after old tabs close.

## iPhone

Serve the contents of dist from a stable HTTPS directory. Keep the same origin and path between releases. Open the URL in Safari, tap Share and Add to Home Screen, then open the installed app online before testing in airplane mode. Localhost on a PC is separate from the iPhone installation.

## Data

IndexedDB starts with empty routine templates. Weeks start Monday. Starting a workout creates a single draft. Choose the split or start empty in Workout. Add exercises, enter sets and check each completed row. Finish keeps checked sets. History edits are applied only on confirmed save. Standalone cardio remains separate.

The installed catalog has 216 exercises. Custom exercises live in IndexedDB. Each workout stores its ordered exercises and sets as one document, including an exercise snapshot and stable IDs. Renaming a custom exercise preserves earlier labels. Previous targets are copied unchecked. A revision check prevents silent overwrites by stale tabs.

Set units are stored individually. Change the display and new-set default in Settings. Volume sums completed weighted working and failure sets in the display unit using 1 lb = 0.45359237 kg. Enter weight per dumbbell. Two-dumbbell movements count both per rep. For alternating single-arm movements use a single-dumbbell custom exercise and total reps. Assistance is recorded separately.

Backup and export are pending. Avoid relying on this preview as the only copy of your records. Clearing site data or losing the device can erase everything. Keep backups outside source control.
