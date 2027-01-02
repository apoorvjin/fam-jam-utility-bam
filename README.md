# Fam Jam Utility Bam

A private desktop toolbox for everyday PDF and photo jobs, made for a person or a family.
It works on Windows, macOS and Linux, and your files stay **on your own computer**: no uploads, no account, no subscription.

<p align="center"><img src="docs/screenshot-home.png" width="820" alt="Home screen"></p>
<p align="center">
  <img src="docs/screenshot-passport.png" width="405" alt="Passport photo resize with crop box">
  <img src="docs/screenshot-organize.png" width="405" alt="Organize PDF pages">
</p>

## What it can do (version 1.0)

**[Product guide (PDF)](docs/Fam-Jam-Utility-Bam-Product-Guide.pdf)**: every feature with screenshots, in 28 pages.

**PDF tools**

| Tool | What it does |
|---|---|
| Merge PDFs | Join PDFs in any order. You can use only some pages of each file and add a bookmark for each file |
| Split PDF | Split by page ranges, every N pages or one file per page, or pick out certain pages |
| Compress PDF | Three levels (Light / Email & uploads / Smallest), a target size (“under 1 MB”) and a black & white option |
| PDF to images | Save pages as JPG or PNG at screen, good or print sharpness |
| Photos to PDF | Turn photos or phone scans into one PDF (A4, Letter or the photo's own size, with margins) |
| Organize pages | See every page and drag to re-order, rotate, duplicate or delete |
| Rotate PDF | Turn all pages or chosen pages |
| Add / remove password | Lock with AES-256 encryption, choosing whether people can print or copy; remove a password you know |
| Watermark | Text such as “CONFIDENTIAL” with your choice of size, colour, see-through level, angle and position, with a live preview |
| Page numbers | Styles like “Page 1 of 10”, six positions, any starting number, option to skip the cover page |
| Sign PDF | Place a photo of your signature; the paper around it becomes see-through |

**Photo tools**

| Tool | What it does |
|---|---|
| Resize photo | Any size in **px, mm, cm or inches** at any dpi, with drag-to-crop. Choose crop / add bars / keep shape / stretch. Can **limit the file size** (e.g. 20–50 KB for exam forms) |
| Ready-made sizes | Passport 35×45 mm, US 2×2 in, exam photo, signature, Instagram, Story, profile picture, YouTube, wallpapers, prints. Save your own presets too |
| Passport photo sheet | Fill 4×6 in, 5×7 in, A4 or Letter paper with passport photos and cutting lines, ready to print |
| Compress photos | Set a quality or a target KB, and optionally shrink very large photos |
| Convert photos | iPhone **HEIC**, PNG, WebP and JPG |
| Crop & rotate | Rotate, mirror, flip, and crop freely or to a fixed shape |
| Remove location | Remove GPS location and other hidden details. JPG and PNG lose no quality |
| Rename photos | Batch rename with patterns like `Goa_2026_{n}` or `{date}_{n}`, in the order the photos were taken |

**Create**

| Tool | What it does |
|---|---|
| QR code maker | Wi-Fi, web links, contacts, UPI payments, WhatsApp, email and more. Save as PNG, SVG or PDF, or print a sheet of many codes |
| Barcode maker | Code 128, EAN-13/8, UPC-A, ITF, Codabar and more, with check digits worked out for you. PNG, SVG or a label sheet |
| Resume builder | A clean one-column resume with three designs and a live preview. It checks dates, gaps, wording and unsupported characters, and saves a PDF that applicant-tracking software reads correctly. Several resumes can be kept |

**Invites** (in the sidebar): invitations and greeting cards for 121 occasions, from birthdays, weddings and housewarmings to Diwali, Onam, Eid, Christmas and "good luck". There are 119 designs, each in several colours, and any design works for any occasion. Search them, or filter by style and colour. Click the words on the card to change them, choose your own colours, and add stickers or a photo: in a frame, across the top, or as the whole card. A card finished in Canva or another app can be brought in as a picture and sent and printed from here. There is ready wording in English and, for many occasions, Hindi. The app keeps the guest list with replies and a head count, writes the WhatsApp or e-mail message for each guest, puts the event on the family calendar, and makes PDFs to print: single cards, several per sheet with cut marks, or a folded card. No watermark and no account. The plan and the comparison with other apps are in [docs/INVITES_PLAN.md](docs/INVITES_PLAN.md).

**Video Create** (in the sidebar): reels from your own photos and clips, cut to the beat of a song.

- **Start** from a folder, chosen files, or a calendar event ("Goa trip"): the app finds the photos and videos from those dates. iPhone photos (HEIC) and HDR videos work.
- **Suggestions:** blurry, dark and repeated shots are left out, the liveliest moments and faces are preferred, and every cut lands on a beat.
- **Music, two ways.** With your own music file, the app finds the beat and saves the song in the video. With a YouTube link, the song plays in YouTube's own player while you tap along, and the clips are cut to your taps. That song is not saved in the video; the app tells you where to start it when you add it in Instagram.
- **Adjust:** reorder, trim, swap, crop, zoom, change the speed, and choose how each clip comes in. Add titles and stickers with the lettering and drawings from Invites. Everything can be undone.
- **Save** as MP4: upright for Reels and Stories (1080 × 1920), portrait, square or wide. No watermark.

**Bills & renewals** (in the sidebar): rent, electricity, subscriptions, insurance and fees with due dates, repeats (month-ends handled), autopay, a payment history and spending summaries. Bills show on the calendar with reminders, and export to CSV.

**Family calendar**

- **Calendar in the left pane:** a month view with coloured dots for each person's events, plus the next thing coming up. Click a day to open the full calendar.
- **Full calendar:** a month grid, a list of each day's events and an event editor (all-day or timed, repeating, who it's for, where, notes). Filter by family member. Home shows what's coming up.
- **Import (.ics) works as an update:** events from Google, Apple or Outlook calendars or school calendars are matched by their calendar ID. Matching events are updated, new ones are added, and nothing is duplicated. Importing the same file again changes nothing. Your own newer edits are kept, events you deleted stay deleted, and you can undo the last import.
- **Export (.ics) works as an update too:** exporting to an existing file merges into it. Changed events are updated, deleted ones are removed, new ones are added, and events added to the file by another app are kept. A second export of an unchanged calendar leaves the file byte-for-byte the same. You can also export just one person's events.
- **Reminders:** each event can have reminders. They show as an in-app notice and a desktop notification, with snooze. They only fire while the app is open.
- **Birthdays and anniversaries:** import from a contacts file (.vcf or .csv, also by dropping it on the Calendar) or add people by hand. They repeat every year.
- **Holidays:** national and regional holiday packs for many countries. Note that the built-in India data has only the fixed national holidays, not festivals that follow the lunar calendar. Follow a holiday .ics feed for those.
- **Follow a calendar:** subscribe to a read-only web calendar (an .ics or webcal link). It refreshes on its own and mirrors the source exactly.
- **Print:** month, week or whole-year calendars as a PDF.
- Every import and export shows what changed (added / updated / unchanged / removed) and is logged in Recent. Reminders, attendees and other details in imported calendars are kept when exporting.

**For the family**

- **Family profiles:** each person has their own favourites, photo presets and list of recent jobs. No passwords needed.
- **Home screen:** a weekly activity strip, a summary of today's jobs and space saved, and a drop area that suggests tools for whatever you drop.
- **Search (Ctrl/⌘ K):** type “merge”, “passport” or “50 kb” to jump straight to a tool or preset.
- **Originals are never changed:** results are saved as new files, such as `Tax (merged).pdf`, either next to the original or in one folder you choose.
- **Recent:** a list of everything you made, with buttons to open the file or show it in its folder.
- **Settings:** dark, light or match-computer theme, plus a larger-text mode.

## Installing

### Option A: let GitHub build the installers (recommended)

1. On GitHub, open the repository → **Actions** → **Build installers** → **Run workflow**.
2. Wait about 15–20 minutes. A **draft release** appears under **Releases** with:
   - Windows: `.msi` and `-setup.exe`
   - macOS: `.dmg` for Apple Silicon (`aarch64`) and Intel (`x64`)
   - Linux: `.deb` and `.AppImage`
3. Download the right file for each computer and install it.

To publish a versioned release instead, push a tag: `git tag v1.0.0 && git push origin v1.0.0`.

### Security warnings on first launch

The installers are not code-signed, which costs money. The app works fine, but each computer asks once:

- **Windows:** “Windows protected your PC” → click **More info** → **Run anyway**.
- **macOS:** open the app, then go to **System Settings → Privacy & Security** → **Open Anyway**.
  If macOS says the app “is damaged”, run `xattr -cr "/Applications/Fam Jam Utility Bam.app"` in Terminal once.

To remove these warnings later, add an Apple Developer ID ($99/year) or a Windows signing certificate to the release workflow. See [Tauri's signing guide](https://v2.tauri.app/distribute/sign/).

### Option B: build on your own computer

You need [Node.js 22+](https://nodejs.org) and [Rust](https://rustup.rs). On Linux you also need the WebKitGTK libraries; see [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
npm install
npm run app:dev      # run the app in development mode
npm run app:build    # build an installer for this computer → target/release/bundle/
```

## How it's built

```
fam-jam-utility-bam/
├─ crates/fjub-core/     Processing engine in Rust: PDF (lopdf), photos (image + fast_image_resize) and video
│                        (finding moments and beats, drawing and mixing; FFmpeg only reads and writes the files).
│                        No UI, unit-tested on its own.
├─ src-tauri/            Desktop app (Tauri 2): background jobs with progress and cancel,
│                        recent list and settings stored as JSON in the app data folder.
└─ src/                  Interface (React + TypeScript + Tailwind)
   ├─ tools/registry.ts  One entry per tool; feeds the sidebar, search, Home suggestions and favourites
   ├─ tools/pdf/*        One screen per PDF tool
   ├─ tools/photo/*      One screen per photo tool
   ├─ components/        File list, drop zone, crop box, tool layout, search…
   └─ lib/               Backend calls, presets, settings store, pdf.js previews
```

- **Previews and PDF → image** use [pdf.js](https://mozilla.github.io/pdf.js/) inside the app window.
- **iPhone HEIC** photos are decoded inside the app (libheif compiled to WebAssembly), so it works the same on every computer.
- Every tool writes to a temporary file and renames it at the end, so you never get a half-written file.

- **Video Create** works out every picture of a video once, in `src/lib/video/plan.ts`. The preview and the saved file both follow that list, so they match.
- **FFmpeg** ships inside the Mac and Windows apps (`scripts/build-ffmpeg.sh` builds it, `src-tauri/engine.conf.json` adds it). On Linux, or when building the app yourself, install FFmpeg first (`sudo apt install ffmpeg`, `brew install ffmpeg`). Licences: [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md).

### Adding a new tool

1. Add the processing function to `crates/fjub-core` (with a test).
2. Add a branch for it in `src-tauri/src/tools.rs` → `run()`.
3. Add an entry to `src/tools/registry.ts` and a screen in `src/tools/<category>/`, then register it in `src/tools/index.tsx`.

The sidebar, search and Home suggestions pick it up automatically.

### Tests

```bash
cargo test --workspace          # 85 tests: PDF, photo and video operations, calendar merging, reminders, subscriptions, vCard
npm test                        # 205 interface tests: page ranges, sizes, presets, calendar dates, QR and barcode encoding, bills, resume layout and checks, invitations and guest lists, cutting videos to a beat
npm run build                   # type-check and build the interface
tests/e2e/run.sh                # 63 end-to-end checks on the real Linux app, saving screenshots to docs/screenshots
node tests/e2e/song.cjs         # 7 checks of Video Create with a YouTube song, using a stand-in for YouTube's player
```

The end-to-end suite starts the real desktop app with `tauri-driver`, loads files into all the PDF and photo tools, runs each one, and checks the files it writes. It also makes a QR code, a barcode and a resume PDF, adds a bill, imports birthdays, and makes an invitation with guests, a picture, a folded PDF and a calendar entry. It makes a reel from a calendar event and a song, and compares the saved video with the preview. It also imports a school calendar three times and updates an exported calendar file. (`ONLY=calendar tests/e2e/run.sh` runs only some steps.) For example, it checks that the exam photo lands between 20 and 50 KB, that GPS data is gone, and that a wrong password is rejected. `run.sh` lists what it needs at the top.

Every push runs all of them in GitHub Actions. See **[docs/FEATURES.md](docs/FEATURES.md)** for a screenshot of every tool before and after it runs.

## Known limits in 1.0

- Watermark and page-number text uses the built-in Helvetica font, which covers English and Western European letters. Hindi and other scripts are not supported yet.
- “Sign PDF” places a picture of a signature. It is not a certified digital signature.
- Compression shrinks the photos inside PDFs (JPEG, plain RGB and greyscale). PDFs that are mostly text or vector drawings only get the lossless tidy-up.
- WebP output is lossless.
- Reminders only fire while the app is open.
- Invites has no online reply page, because that needs a server. Guests reply on WhatsApp through a link or QR code, and you mark the answer in the guest list. WhatsApp doesn't let an app attach the picture, so you paste it into the chat.
- The resume builder supports Latin-script text. Hindi and other complex scripts are flagged as unsupported rather than printed wrongly. There is no Word export yet.
- Video Create keeps one song per video and has no automatic captions. YouTube's player needs the internet, and a few songs don't allow playing outside YouTube; you can then play them in your browser and tap along. Instagram may mute a video that has a well-known song saved in it.
- Phone sync for the calendar is not included. Use .ics import and export.

See [PLAN.md](PLAN.md) for the roadmap, including OCR, white-background passport photos and a scan cleaner.
