# FORGE

Phase one of a local-only fitness PWA. See Gym_Tracker_PRD.md for the complete roadmap.

## Windows development

Use Node 26 and npm.cmd. Run `npm.cmd ci` then `npm.cmd run dev`. Open the printed localhost URL. Development does not install a service worker.

## Production check

Run `npm.cmd run build` then `npm.cmd test`. The test uses installed Microsoft Edge with a temporary isolated profile and a local server. Use `npm.cmd run preview` for manual testing. Reload once the service worker controls the page to verify offline use. Updates activate after old tabs close.

## iPhone

Serve the contents of dist from a stable HTTPS directory. Keep the same origin and path between releases. Open the URL in Safari, tap Share and Add to Home Screen, then open the installed app online before testing in airplane mode. Localhost on a PC is separate from the iPhone installation.

## Data

IndexedDB starts with empty routine templates. Weeks start Monday. Start Workout saves one draft. Set logging and finishing are pending. Cardio saves today's activity and duration immediately. Editing and backup/export are pending. Avoid relying on this preview as the only copy of your records. Clearing site data or losing the device can erase everything. Keep backups outside source control.
