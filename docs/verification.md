# Verification status

## Branch `older-look`: second island, outfits and best score in the app (2026-12-09)

Verified commit: `22e21e71617a9ad9e53d702e1f50c032a6e719b3`. Later commits on the branch change only docs. Not merged to `main`.

[Android CI run 48353747015](https://github.com/TJ-90/undu-anki/actions/runs/48353747015) (manual dispatch, AnkiDroid provider gate on, Android 15 emulator, synthetic data). All 3 jobs pass. The emulator suite ran 22 tests with 0 failures and 5 skipped: the 3D render test, and four AnkiDroid tests that the gate job then runs with AnkiDroid installed.

| Check | Result |
|---|---|
| Runner and island rules under node (30 tests, one of which requires the Kotlin catalogue to equal the page's), Kotlin unit tests, `lintDebug`, `lintRelease`, `assembleDebug` | pass |
| `SaveMigrationTest`: three older saves upgrade to schema 3 with every row kept. A schema 1 save; a schema 2 save with a full, rescued island, one paid ticket and one earned ticket; a schema 2 save with decorations on spots 2 and 5 and no rescue yet. The upgraded tables equal a fresh install's | pass |
| `HostParityTest`: 41 scripted moves (buy, place, take back, wear, sail, finish a mission; allowed and refused) get the same answer and leave the same island state in `hostrules.js`, run by the device's WebView, and in the app's database | pass |
| `IslandPersistenceTest`: a second island, an outfit and the best score survive closing and reopening the save | pass |
| `SailingBridgeTest`: a sail asked from the page inside a real `GameView` moves the save and asks for the island screen once; a refused sail does neither | pass |
| Demo flow, parent settings and live mode without AnkiDroid, on the restyled screens | pass |
| AnkiDroid 2.25.3 provider gate and `revlog` check (eases 1, 2, 3, 4, 3, 1) | pass |
| End-to-end live flow (connect, choose deck, study 3 cards, earn mission), then `revlog`: three Good reviews | pass |
| `GameRenderTest` | loaded and reported; **ends skipped**, as on `blocky-3d-game` below |

Debug artifact `mischief-island-debug-22e21e7`: `app-debug.apk`, SHA-256 `e246da3c95a18c3328a4ab4513538c664d3749ed17cf6a9bcb20b6432d3d11c0` (downloaded file matched `SHA256SUMS`). Disposable build, not the family app. The artifact before it, `mischief-island-debug-e2878ce` from [run 48205731086](https://github.com/TJ-90/undu-anki/actions/runs/48205731086) (SHA-256 `d29818dca5891c70409f654b3a3cd98c586a09c10209532a7d97c31ebe0b0392`), holds the same app code: the commit between the two adds device tests only.

Screens looked at: emulator screenshots of the restyled home, question, answer, mission-ready and parent settings screens (`game-screenshots/` in `instrumentation-reports-48205731086`). The lettering is readable and fits its buttons. That emulator is 320 by 640 dp, smaller than current phones, so two rating labels wrap onto a second line and the fourth rating button needs a scroll there. The island and runner pages show the no-graphics card on the emulator. The snow island, the outfits and sailing were looked at only in desktop Chromium, on the same page the app bundles.

An independent reviewer read `09ff9bb..e2878ce` and replayed the upgrade SQL: no critical or high finding. The two test gaps it named are closed in `22e21e7`. Three points were left as they are, because the game as written cannot reach them: the app stores whatever best score the page reports; a negative star count from the page counts as none collected, so the mission still pays its 10 stars, where `hostrules.js` pays nothing; and a save that names an island the catalogue no longer has shows the first island but cannot buy or place there.

Not verified for this branch:

- **The upgrade on a phone.** Each debug build has its own throwaway key, so the old test build has to be uninstalled first, and that erases its save. The upgrade from schema 2 to 3 has run on the Android 15 emulator (SQLite 3.44) and on desktop SQLite 3.41 and 3.54, not on Android 8 to 14. It creates, copies, drops and renames tables, which SQLite 3.18 (Android 8) supports.
- **3D drawing, frame rate and touch on a phone**, as for `blocky-3d-game`. The snow island adds falling snow, so it draws more than the first island.
- Everything under "Not verified" at the end of this file.

## Branch `blocky-3d-game`: 3D runner and island (2026-12-08)

Verified commit: `7207d1f6a8e6cf7a909005ccc34eb42477274efe`. Later commits on the branch change only docs. Not merged to `main`.

[Android CI run 47972168680](https://github.com/TJ-90/undu-anki/actions/runs/47972168680) (manual dispatch, AnkiDroid provider gate on, Android 15 emulator, synthetic data). All 3 jobs pass:

| Check | Result |
|---|---|
| Runner rules in `sim.js` under node (11 tests), Kotlin unit tests, `lintDebug`, `lintRelease`, `assembleDebug` | pass |
| Emulator suite without AnkiDroid: demo flow, live mode refuses without AnkiDroid, save migration, progress and island persistence, card screening, all with the new home and question screens | pass |
| `GameRenderTest`: home, runner and island pages load inside the app from bundled assets and report through the bridge | loaded and reported; **ends skipped**, see below |
| AnkiDroid 2.25.3 provider gate and `revlog` check (eases 1, 2, 3, 4, 3, 1) | pass |
| End-to-end live flow through the restyled screens (connect, choose deck, study 3 cards, earn mission), then `revlog`: three Good reviews | pass |

Debug artifact `mischief-island-debug-7207d1f`: `app-debug.apk`, SHA-256 `348ee0319f7405d112149dff086d4f34b3cdb98f5169b90a032cd36d97a20561` (downloaded file matched `SHA256SUMS`). Disposable build, not the family app.

**3D drawing inside the app is not proven.** The Actions emulator has a software GPU and its WebView (Chrome 124) answers "WebGL is not available" (measured in [run 47968924755](https://github.com/TJ-90/undu-anki/actions/runs/47968924755); turning WebView's GPU blocklist off left the emulator with no test finishing in 19 minutes). On that emulator the pages show the no-graphics card with a Home button, and `GameRenderTest` marks itself skipped. On a phone the same test requires all three scenes to draw.

What was looked at instead: the same page in desktop Chromium, frame by frame, for the run, jump, slide, bump, win, loss, tutorial, pause, result card, island, shop and tablet layout. Desktop Chromium and Android WebView share a rendering engine but not a GPU driver, so this is strong evidence of the look and weak evidence of phone behaviour.

Still to check on a real phone or tablet before a child uses this build:

- The three scenes draw (home island, runner, island) and the runner holds at least 30 fps for a full 60 second run.
- Swipes and the on-screen buttons feel right; sound and vibration work and their parent switches turn them off.
- A device whose WebView has no WebGL cannot play the runner at all. There is no second renderer. Earned tickets stay saved.

An independent reviewer read the change before the last fixes: reward settlement, the WebView boundary, the rules port and the live review path were found sound; the robustness points it raised are fixed in `cf1974a`.

## Branch `actions-demo-build`: live study (2026-11-07)

Last verified commit: `de14a4feea474a0d97f28e1821590f649afd8bb6` on branch `actions-demo-build`. Later commits may change only docs. Table = evidence for that commit. All CI checks ran in GitHub Actions on Android 15 emulator (x86_64), synthetic data only.

[Android CI run 42345222879](https://github.com/TJ-90/undu-anki/actions/runs/42345222879) (manual dispatch, AnkiDroid provider gate on). All 3 jobs pass:

| Check | Result |
|---|---|
| Unit tests, `lintDebug`, `lintRelease`, `assembleDebug` | pass |
| Emulator suite without AnkiDroid (demo flow, live mode refuses without AnkiDroid, save migration 1→2, progress + island persistence, on-device card screening incl. numeric apostrophe codes) | pass |
| AnkiDroid 2.25.3 provider gate: access, scheduler, four ratings, interrupted-review recovery, deck isolation + descendants, learn-ahead, deck + note inspection | pass |
| AnkiDroid own `revlog` after gate: exactly six submitted reviews, eases 1, 2, 3, 4, 3, 1, elapsed within 10 ms | pass |
| End-to-end live flow through real app screens (connect, choose + inspect deck, study 3 cards, earn mission), then `revlog`: three Good reviews, three confirmed journal entries | pass |

Debug artifact `mischief-island-debug-de14a4f`: `app-debug.apk`, SHA-256 `219c32d5e1245b7cae647fe46dd699e81f42011ee456c415f9300e246580b4ca` (downloaded file matched `SHA256SUMS`). Toolchain: Java 17, Gradle 8.9, AGP 8.7.3, Kotlin 2.0.21. Disposable build (applicationId suffix `.debug`), not family app. Each CI debug build has own throwaway signing key: old test build must be uninstalled before new one installs.

Earlier code-verified commit `ffa5816` (run 42246308952): same checks pass; artifact SHA-256 `d53fb0d50146d6c57c4866d590476fca67ecb57eaae43e0fa660f389c3baee2b`.

Detail, observed scheduler values, test coverage: [anki-compatibility.md](anki-compatibility.md).

## Real phone check (2026-11-07, manual, over adb)

- Phone: model I2019, Android 14. Had AnkiDroid 2.21.1. App refused it (only 2.25.3 verified). Parent updated AnkiDroid to 2.25.3; app then showed "Connected to AnkiDroid 2.25.3".
- Child deck inspected through the app: one Basic note type, 331 notes. First build rejected 85 of 331. Cause: **screening bug in this app**, not the deck. All 85 had an apostrophe stored as `&#x27;`; screening allowed only `&#39;`. Old message wrongly blamed images/sounds/links.
- Fix in `4ac5fa1` (report now names real reason per note, counts only, no card text) and `de14a4f` (accept numeric codes for ordinary printable characters; invalid, surrogate, control, unknown named codes like `&rarr;` still rejected).
- Result on phone with `de14a4f` build: "All 331 notes can be shown: Basic (331, Front / Back)". Deck saved in app settings.
- **No review submitted. No card shown on screen.** AnkiDroid scheduling untouched (deck counts same before and after).

## Not verified

- **Family-signed APK + in-place upgrade (blocker):** no signing secrets configured, Family workflow runs only on `main`. [Family run 42228060400](https://github.com/TJ-90/undu-anki/actions/runs/42228060400) failed early on missing `ANDROID_KEYSTORE_BASE64`, as designed. Two signed builds same signer + install-over-install keeping island still to do. See [signing.md](signing.md).
- **First real review on phone:** how real cards render (apostrophes, formatting), real rating written once to real collection, confirm in AnkiDroid. Not done. Ratings on real collection hard to undo: parent rate one card first, check AnkiDroid.
- **Physical device play:** frame rate (plan asks ≥ 30 fps full run), touch, phone/tablet layouts, screenshots unmeasured. Emulator tests drive logic and screens, not child hands.
- **Other AnkiDroid or Android versions:** only AnkiDroid 2.25.3 (emulator Android 15, phone Android 14 for screening only). Other releases blocked in app on purpose.
- **Offline / airplane mode, API disabled or permission revoked mid-session, background or interruption during real review,** parent walkthrough with text scaling + large screens: no automated coverage. Live study screens (reveal, rate, pause message, parent resolution of unconfirmed review) covered only by one happy-path flow plus unit tests of logic.
- **Fun and learning benefit** not claimed. Tests show correctness, not that child enjoys it or remembers more.

Never put private deck content or signing secrets in logs, artifacts or this file.
