# Changelog

## 0.8.0

### Changed

- A new look built around a floating icon rail instead of the sidebar: brand, a "New conversation" button, the sections as round icons with Settings at the foot, then Voice and the assistant's status. Pages sit as white rounded cards on a warm canvas, with pill-shaped buttons and fields and large page titles.
- Nothing animates any more: no animated icons, no hover or fade transitions, drawers and toasts appear at once. Loading spinners, the voice orb and the memory cortex still move.
- Stat cards show an icon for what they count.
- The current page and switched-on toggles are the solid dark pill (light in the dark theme); tabs and filters mark the selection with a soft grey.
- On touch screens every control is at least 44 px, checkboxes included.

### Fixed

- The notifications page works on a phone: the list first, the message on tap, with a way back.
- In a narrow notifications list, "Mark all read" no longer gets cut off.
- On short screens Settings no longer scrolls out of the navigation.
- Charts show where the keyboard focus is.

## 0.7.1

### Fixed

- An update is offered only once npm can actually deliver the new package. Right after a release, npm names the new version minutes before its download works; installing in that window failed and rolled back.

## 0.7.0

### Changed

- Rookery has a new identity, Riso: a real rook drawn like a risograph print, a soft Fraunces wordmark and a Paper, Ink, Blue and Sunflower palette. It replaces Rascal everywhere: logos, app icon and favicons, README banner and social card.
- Light theme on warm paper with blue actions and a sunflower current page; dark theme on deep ink with sunflower actions. Headings are set in Fraunces.
- The rook greets you on the chat welcome screen and appears in the empty states for tasks, schedules, memories, the dashboard, read notifications, failed searches and a lost server connection.
- Agents have rook portraits in the agent list and on their page; each agent keeps the same one.
- The voice stage, the terminal palette and the terminal logo follow the new colours and mark.

### Fixed

- The organization chart picks up the theme colours when the page is opened directly, not only after switching themes.

### Added

- A model sheet, spot illustrations and a pipeline that traces the marks and outlines the wordmark from the masters, with checks for the marks, the illustrations and theme contrast.

## 0.6.1

### Changed

- The app icon and favicon have no background any more: Rascal carries a Coral contour with an Ink edge and reads on light, dark and Coral surfaces alike.
- Telegram pushes no longer carry a "Mark as read" button. Buttons on messages already on the phone still work.
- A schedule result on the phone leads with the job's name and goes straight to its output, without the timestamp and trigger line above it.

### Fixed

- Text and hover states are readable in both themes: darker secondary text, hover tones of their own for filled buttons, a ghost hover that shows on grey surfaces, visible table-row hover, undimmed small icons, and Acid for pressed toggles.
- The sidebar count on the active entry was invisible in both themes.
- Tab counters with three digits no longer overflow their badge.

## 0.6.0

### Changed

- Rookery now uses the Rascal identity: a cursor-carrying rook, custom slanted wordmark, and Coral, Acid, Ink and Cream palette.
- Applied the identity across light and dark web themes, navigation, assistant avatars, the voice stage and both terminal interfaces.
- Replaced README artwork, app icons, favicons and social-sharing imagery. Campaign banners stay in documentation and sharing assets.

### Added

- A complete brand kit with editable SVG logos, transparent PNG variants, original artwork, font licenses and visual guidelines.
- Reproducible asset builds, optional raster-to-vector authoring, and checks for logo geometry, small icons and interface contrast.
- The README banner is included in the standalone npm package.

## 0.5.4

### Security

- `/login` is limited to the instance's owner, the first ID in `allowedUserIds`. In 0.5.3 anyone on the allowlist could use it to sign the instance into their own Claude account, or cancel a login the owner had started.

## 0.5.3

### Added

- `/login` in Telegram renews an expired Claude Code sign-in without a terminal at the server. It runs `claude auth login` there, sends the sign-in link, and takes the next message as the code the page shows; that message is deleted again, and the result comes back as a reply. No browser window opens on the server. A turn that fails because the sign-in has expired now says to send `/login`.

## 0.5.2

### Fixed

- An agent run is no longer reported done while sub-agents, workflows or background commands it started inside its Claude Code terminal are still running. The Stop hook alone used to end the run, so a lead that sent research agents off and said "I'll write the document once they report back" closed its task with that sentence and the real result went nowhere. Now such a stop holds the run open, the task card notes what it waits for, Claude Code wakes the agent with each result, and the report after the last one is the final report, sent to the requester once.
- A run that hits `org.assignmentTimeoutMs` while still waiting fails as `Incomplete: ...` with its last interim report instead of ending as done. The message says what the run was doing: waiting for its sub-agents, or writing the final report once they were all back.
- A report-back reached the assistant's chat three times. Claude Code 2.1.296 writes pasted text to its transcript wrapped in `<pasted_content>` tags, which Rookery read as one of Claude Code's own wrappers: the message looked unsent, and the acceptance check typed it again every 3 s while Claude Code was already answering it. Pasted messages are now recognised, so each one is typed once.
- A sub-agent whose notification says it "is waiting on its own background work" (Claude Code 2.1.299) is not counted as back: it holds the run while the agent's report still says it is waiting. After a final-sounding report the run ends unless such a sub-agent reports again within two minutes - live, some notified again with "finished" and others delivered their final result under that label and never notified again.
- When a sub-agent's result lands right behind the agent's stop, Claude Code wakes the agent with it by itself; the run no longer types a request for the final report on top, which only queued a second turn.

### Added

- Agents left with only background commands running are asked to stop or finish them; a report that says it is still waiting, with nothing left running, gets one request for the final report.
- Warnings on the task card when a `done` report reads like an interim note, or a file the task asked for does not exist.
