# Primordial: Evolution Story

A turn-based 3D evolution game. Guide one family of cells through eight eras, from the first ocean to antibiotics today. It runs in any modern browser and is also packaged as an iPhone and iPad app.

- **Four actions, real trade-offs.** Grow, Share, Mutate and Shelter, paid for with energy. The buttons show the true odds.
- **Surprise events and branching traits**, so no two stories play the same.
- **Live synth score.** Each era has its own scale, tempo and instruments, and the music follows the danger. There are no audio files.
- **Field guide** with the science, a glossary, what the game simplifies, and sources.
- **Daily challenge**, trophies, three difficulty levels and saved progress. No accounts, ads or tracking.

## Play it on the web

`.github/workflows/pages.yml` tests the game and publishes it to `https://kroy3.github.io/primordial-app/` on every push to `main`. One-time setup:

1. GitHub Pages needs a **public** repository on a free GitHub plan: Settings > General > Danger Zone > Change visibility.
2. Settings > Pages > Source > **GitHub Actions**.
3. Actions > "Publish web game" > Run workflow (or push to `main`).

## Work on it

There is no build step. Run `python3 -m http.server -d Primordial/Web` and open <http://localhost:8000>.

| File in `Primordial/Web/` | What it does |
|---|---|
| `js/engine.js` | the rules: eras, odds, traits, events, scoring. No graphics, fully repeatable from a seed |
| `js/content.js` | all story and field-guide text |
| `js/world.js` | the 3D scenes |
| `js/audio.js` | music and sound effects |
| `js/ui.js` | screens, saving and game flow |
| `sw.js`, `manifest.webmanifest` | offline play and home-screen install (web only). If you add a file, list it in `sw.js` |

`node --test tests/engine.test.js` checks the rules. `node tests/bots.js soup` plays one era with automated players and prints win rates; use it after changing any number in `engine.js`.

# iOS app package

Everything needed to put the game on the App Store, built without a Mac.

```
Primordial/                  the iPhone/iPad app
  PrimordialApp.swift        app entry point (SwiftUI)
  GameView.swift             full-screen game view, haptics, offline loading
  Info.plist                 app settings (portrait iPhone, any orientation on iPad, no encryption)
  PrivacyInfo.xcprivacy      privacy manifest: no tracking, no data collected
  Assets.xcassets/           1024 px app icon, launch colour, accent colour
  Web/                       the game itself (HTML, three.js, fonts), bundled for offline play
project.yml                  Xcode project definition (XcodeGen)
ExportOptions.plist          tells Xcode to upload the build to App Store Connect
.github/workflows/testflight.yml   builds on a GitHub cloud Mac and uploads to TestFlight
AppStore/metadata.md         every App Store Connect field, ready to paste
AppStore/screenshots/        iPhone 6.9" (1320x2868) and iPad 13" (2064x2752) screenshots
docs/privacy.html, docs/support.html   pages for the required Privacy and Support URLs
CREDITS.md                   licenses for three.js and the fonts, book citation
```

## What you need

1. **Apple Developer Program** membership, $99/year: <https://developer.apple.com/programs/enroll/>. Enrolling as an individual takes about a day to approve.
2. **A GitHub account.** Make the repository **public**: cloud Mac minutes are free for public repositories and limited on private ones, and free GitHub Pages also needs a public repository.
3. No Mac is needed.

## Step 1: Put this folder on GitHub

1. Create a new public repository on github.com, for example `primordial-app`.
2. Upload everything in this folder, including the hidden `.github` folder. (On github.com: "Add file" > "Upload files". If the hidden folder doesn't upload, create `.github/workflows/testflight.yml` with "Add file" > "Create new file" and paste its contents.)

## Step 2: Host the Privacy and Support pages

Follow "Play it on the web" above. The same workflow publishes these pages next to the game:

- `https://YOUR-GITHUB-NAME.github.io/primordial-app/privacy.html`
- `https://YOUR-GITHUB-NAME.github.io/primordial-app/support.html`

## Step 3: Create the app record in App Store Connect

1. <https://appstoreconnect.apple.com> > Apps > "+" > New App.
2. Platform iOS, name **Primordial: Evolution Story**, language English (U.S.), SKU `PRIMORDIAL-001`.
3. Bundle ID: if `com.kroy3.primordial` isn't in the list, register it first at developer.apple.com > Certificates, IDs & Profiles > Identifiers > "+" > App IDs > App, Explicit Bundle ID `com.kroy3.primordial`. (To use another ID, change `PRODUCT_BUNDLE_IDENTIFIER` in `project.yml` to match.)

## Step 4: Create an App Store Connect API key

1. App Store Connect > Users and Access > Integrations > App Store Connect API > Team Keys > "+".
2. Name it `GitHub build`, role **Admin** (needed so the cloud Mac can create your signing certificate).
3. Download the `.p8` file. **You can only download it once.** Note the **Key ID** and the **Issuer ID** shown at the top of the page.
4. Find your **Team ID**: developer.apple.com > Account > Membership details.

## Step 5: Add four secrets to GitHub

Repository > Settings > Secrets and variables > Actions > "New repository secret":

| Name | Value |
|---|---|
| `APPLE_TEAM_ID` | your 10-character Team ID |
| `ASC_KEY_ID` | the Key ID |
| `ASC_ISSUER_ID` | the Issuer ID |
| `ASC_KEY_P8` | open the `.p8` file in a text editor and paste all of it, including the BEGIN/END lines |

## Step 6: Build and upload

Repository > Actions > "Build & upload to TestFlight" > "Run workflow". It takes about 10 to 15 minutes. A green tick means the build reached App Store Connect. Apple then processes it for another 10 to 30 minutes and emails you.

The first run is also the first time the Swift code is compiled, because it couldn't be compiled where it was written. If it fails, open the red step, copy the error and fix it (or paste it back to Claude).

## Step 7: Test on your phone with TestFlight

1. Install **TestFlight** from the App Store on your iPhone or iPad.
2. App Store Connect > your app > TestFlight > Internal Testing > add yourself.
3. Open the invite on your phone and install Primordial.

Before submitting, check that:
- it plays smoothly through all 8 eras, with sound
- it works in airplane mode
- the haptics fire when you win a gene and when cells die.

## Step 8: Fill in the listing and submit

1. Copy every field from `AppStore/metadata.md` into App Store Connect.
2. Upload the screenshots from `AppStore/screenshots/`.
3. Under "Build", choose the build from TestFlight.
4. App Privacy: **Data Not Collected**. Age Rating: answer as in `metadata.md`.
5. Click **Add for Review**, then **Submit**. Review usually takes 1 to 3 days.

## If Apple rejects it under Guideline 4.2 (Minimum Functionality)

This is the main risk for an app whose game runs in a web view. In the Resolution Center, reply that:
- it's a complete game, not a website
- every file is bundled and it works offline
- it uses native haptics and full-screen presentation
- it has no links outside the app.

If they still refuse, the next steps are to add more native features (Game Center achievements for each era, native sound) or to port the scenes to SpriteKit or SceneKit.

## Updating the game later

Change the files in `Primordial/Web/` and run the workflow again. The build number goes up automatically. To release a new version to the store, raise `MARKETING_VERSION` in `project.yml`, for example to `1.0.1`.
