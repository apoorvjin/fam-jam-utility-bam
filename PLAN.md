# Fam Jam Utility Bam — Build Plan

> **Status (Dec 2026): version 1.0 is built.** Phases 0–4 are in the repository, and phase 5 extras are still to do.
> Differences from this plan:
> - Rendering PDFs to images and HEIC decoding run inside the app window (pdf.js, libheif-wasm) instead of a native pdfium library. This keeps installers small and the same on every OS.
> - Settings and the recent list are stored as small JSON files instead of SQLite.
> - Auto-update is not set up yet. New versions come from the "Build installers" GitHub workflow.
>
> See README.md for what's included and how to install it.

A private, offline desktop toolbox for a person or a family: PDF tools, photo tools,
and other everyday utilities in one calm, good-looking app. Buy/install once, no
accounts, no uploads, no subscription.

---

## 1. Guiding principles (family-first)

| Principle | What it means in practice |
|---|---|
| **Private by default** | Every file is processed on the computer. No cloud, no login, no telemetry unless a user turns it on. |
| **Never destroy originals** | Output always goes to a new file (`name (merged).pdf`, `name (600x600).jpg`). Originals are never overwritten. |
| **Anyone can use it** | Big drop zones, plain words ("Make smaller", not "Recompress XObjects"), sensible defaults, one obvious **Go** button. |
| **Presets over settings** | Common family jobs are one click: *Passport photo*, *Visa photo*, *Exam form photo under 50 KB*, *Email-friendly PDF*. |
| **Shared family profiles (optional)** | Saved presets and recent jobs per person ("Mom", "Aarav") on a shared computer. No passwords needed. |
| **Cross-platform** | Windows, macOS and Linux from one codebase. |

---

## 2. Look & feel (based on the reference screenshot)

The reference shows a dark, three-zone layout: left sidebar, large content pane, and a
global "Search, or create anything…" bar. We map it like this:

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ● ● ●   [≡] [+]                       🔍 Search tools, or drop a file…   │
├───────────────────┬──────────────────────────────────────────────────────┤
│ ☀ Home            │  Good evening, Priya                                 │
│ 🕘 Recent         │  [ 3 jobs today ]  [ 12 MB saved ]                   │
│ 📄 PDF Tools      │                                                      │
│ 🖼 Photo Tools    │  ┌─────────── Drop files anywhere ───────────┐       │
│ 🧰 More Tools     │  │   PDFs → suggests Merge / Compress / …    │       │
│                   │  │   Photos → suggests Resize / Convert / …  │       │
│ Favorites ⌄       │  └───────────────────────────────────────────┘       │
│ ⭐ Merge PDF      │                                                      │
│ ⭐ Passport photo │  Recent                                              │
│                   │  ✓ Merged 4 PDFs → Tax_2026.pdf      [PDF]   16:00   │
│ Presets ⌄         │  ✓ Resized 12 photos → 1080×1080    [Photo]  15:42   │
│ 🪪 Visa photo     │  ✓ Compressed Lease.pdf 8.1→1.2 MB  [PDF]    10:05   │
│ 📝 Exam photo     │                                                      │
│                   │                                                      │
│ Family ⌄          │                                                      │
│ 👤 Me  👤 Mom  +  │                                                      │
└───────────────────┴──────────────────────────────────────────────────────┘
```

- **Sidebar**: Home, Recent, tool categories, Favorites (pinned tools), Presets, Family profiles — mirrors *Today / Upcoming / Favorites / Recent / Folders* in the reference.
- **Home ("Today")**: greeting, small stat chips (like "2 events / 1 daily habit"), a big drop zone, and the recent-jobs list styled like the reference's task list (status icon, title, timestamp, coloured tag `PDF` / `Photo`).
- **Command bar (⌘K / Ctrl+K)**: type "merge", "passport", "compress" → jump straight to a tool. Dropping a file on it suggests matching tools.
- **Tool screen**: left = file list (drag to reorder, thumbnails), right = options panel, bottom = big **Go** button + progress, then **Open file / Show in folder**.
- **Theme**: dark by default with light mode; rounded cards, subtle borders, one accent colour; follows OS theme.

---

## 3. Feature list

### 3.1 PDF tools

| Tool | Details | Phase |
|---|---|---|
| **Merge PDFs** | Drag to reorder files; optional page ranges per file; add bookmarks per source file. | 1 |
| **Split PDF** | By ranges (`1-3, 7, 10-end`), every N pages, one file per page, or by bookmarks. | 1 |
| **PDF → Image** | PNG/JPG, choose DPI (72/150/300), all or selected pages, zip option. | 1 |
| **Image → PDF** | Many photos/scans → one PDF; page size (A4/Letter/fit), margins, orientation. | 1 |
| **Compress PDF** | Presets: *Light* (lossless clean-up), *Email* (~150 dpi images), *Smallest* (~96 dpi, grayscale option). Show before/after size. Optional "target size" (e.g. under 2 MB). | 2 |
| **Organize pages** | Thumbnail grid: reorder, rotate, delete, duplicate, insert blank page. | 2 |
| **Rotate PDF** | Whole doc or selected pages. | 2 |
| **Protect / Unlock** | Add password; remove password you know. | 3 |
| **Watermark & page numbers** | Text/image watermark, position, opacity; page number formats. | 3 |
| **Fill & sign** | Place a saved signature image / text on pages. | 3 |
| **PDF → Text / OCR** | Extract text; OCR scanned PDFs into searchable PDFs (Tesseract). | 4 |

### 3.2 Photo tools

| Tool | Details | Phase |
|---|---|---|
| **Resize to custom size** ⭐ | Enter **width × height** in **px, mm, cm or inches** (+ DPI for physical units). Aspect-ratio lock. Fit mode: *Fit (pad)*, *Fill (crop)*, *Stretch*. Interactive crop box so the user chooses what is kept. Batch support. | 2 |
| **Resize to file size** ⭐ | "Make this under 50 KB / 200 KB / 1 MB" — auto-tunes quality and, if needed, dimensions. Very common for government, school and job forms. | 2 |
| **Photo presets** | Passport (35×45 mm), US visa (2×2 in / 600×600 px), Indian exam forms (e.g. 200×230 px < 50 KB), signature (140×60 px < 20 KB), Instagram (1080×1080 / 1080×1350), WhatsApp DP, wallpaper (screen size). Users can save their own. | 2 |
| **Convert format** | HEIC (iPhone) / JPG / PNG / WebP / BMP / TIFF, batch. | 2 |
| **Compress photos** | Quality slider with live preview + size estimate. | 2 |
| **Crop / rotate / flip** | Free or preset aspect ratios; straighten. | 2 |
| **Print sheet** | Tile N passport photos onto a 4×6 in / A4 sheet ready to print. | 3 |
| **Remove location & metadata** | Strip EXIF/GPS before sharing. | 3 |
| **Batch rename** | `Goa_2026_001.jpg …` using date taken / counter. | 3 |
| **Background to white** | For passport photos (on-device ML model). | 4 |

### 3.3 More tools (later)

QR code maker, unit/size converter, file-size checker, "scan" cleaner (deskew + contrast for phone photos of documents → PDF), video-to-GIF, audio trim. Added through the same tool system (see §4.3) without touching the core.

---

## 4. Architecture

### 4.1 Recommended stack

| Layer | Choice | Why |
|---|---|---|
| App shell | **Tauri 2** (Rust) | ~10–20 MB installers vs ~150 MB for Electron; native file dialogs, drag & drop, auto-update, code signing on all 3 OSes. |
| UI | **React + TypeScript + Vite**, **Tailwind CSS**, **shadcn/ui** (Radix), **cmdk** for the command bar, **dnd-kit** for reordering | Fast to build the polished, dark, card-based look in the reference. |
| PDF engine | **lopdf** (merge/split/rotate/organize/compress object streams) + **pdfium** via `pdfium-render` (rendering pages to images, thumbnails) | Pure-Rust editing; pdfium is the Chrome PDF engine (Apache-2.0) for accurate rendering. |
| PDF compression | Re-encode embedded images with `image` + **mozjpeg**, downsample to target DPI, deduplicate objects, compress streams. Optional Ghostscript sidecar for extra-aggressive mode *(AGPL — fine for personal use, review before any public distribution)*. | |
| Image engine | `image` + **fast_image_resize** (high-quality Lanczos), **mozjpeg**, **oxipng**, `webp`, **libheif** for HEIC | Fast, good quality, small output. |
| Storage | **SQLite** (`rusqlite`) in the app-data folder | Recent jobs, presets, favorites, family profiles, settings. |
| OCR (later) | Tesseract sidecar | Offline. |

> Alternative if the team prefers one language: **Electron + Node** (`pdf-lib`, `sharp`, `pdfjs`). Easier for web devs, but much bigger and slower. Tauri is recommended.

### 4.2 High-level structure

```
fam-jam-utility-bam/
├─ src/                      # React UI
│  ├─ app/                   # layout: Sidebar, CommandBar, Home
│  ├─ tools/                 # one folder per tool (UI + options form)
│  │   ├─ pdf-merge/
│  │   ├─ photo-resize/
│  │   └─ …
│  ├─ components/            # DropZone, FileList, PageGrid, CropBox, Progress…
│  └─ lib/                   # tool registry, IPC client, presets
├─ src-tauri/
│  ├─ src/
│  │   ├─ jobs/              # job queue, progress events, cancellation
│  │   ├─ pdf/               # merge, split, compress, render…
│  │   ├─ image/             # resize, target-size, convert…
│  │   ├─ db/                # SQLite: history, presets, profiles
│  │   └─ commands.rs        # Tauri commands exposed to the UI
│  └─ binaries/              # pdfium, (optional) gs, tesseract per OS
└─ tests/fixtures/           # sample PDFs & photos
```

### 4.3 Tool plug-in pattern

Every tool is a self-describing unit so new tools are cheap to add:

```ts
// src/tools/photo-resize/index.ts
export const tool: ToolDef = {
  id: "photo.resize",
  name: "Resize photo",
  category: "photo",
  keywords: ["size", "dimensions", "passport", "pixels"],
  accepts: ["image/*", ".heic"],
  optionsSchema,            // zod schema → auto-built form + validation
  defaults,
  presets: ["passport-35x45", "us-visa-2x2", "insta-square"],
  run: (files, opts) => invoke("photo_resize", { files, opts }),
};
```

The registry feeds the sidebar, command bar, "suggested tools on drop", favorites and presets automatically.

### 4.4 Job runner

- Every run becomes a **Job** (id, tool, inputs, options, status, output paths, bytes before/after).
- Runs in a Rust worker pool (`tokio` + `rayon`) so the UI never freezes; streams progress events (`job://progress`) to the UI; supports **Cancel**.
- Writes to a temp file, then atomically moves to the final name → no half-written files.
- Saved to SQLite → powers the **Recent** list and "Run again with same settings".

### 4.5 Key algorithm: photo "resize to target size"

1. Convert requested size to pixels (`mm → px = mm / 25.4 × DPI`).
2. Apply fit mode (crop box from the UI for *Fill*; letterbox colour for *Fit*).
3. Resize with Lanczos3; embed DPI in metadata (so print shops print at the right size).
4. If a **max file size** is set: binary-search JPEG quality (95 → 40) with mozjpeg; if still too big, step dimensions down 10% and repeat (only when the user allows it).
5. Report final size, dimensions and quality to the user.

---

## 5. Delivery phases

| Phase | Scope | Outcome |
|---|---|---|
| **0. Foundation** (≈1–2 wks) | Tauri + React scaffold, dark/light theme, sidebar, Home, command bar, global drop zone, tool registry, job runner with progress/cancel, SQLite, CI building Win/Mac/Linux. | Empty but beautiful shell that can run a dummy tool end-to-end. |
| **1. PDF essentials** (≈2 wks) | Merge, Split, PDF → Image, Image → PDF; thumbnails via pdfium; Recent jobs list. | First genuinely useful release (v0.1). |
| **2. Photo tools + compression** (≈3 wks) | Custom resize (units, DPI, fit modes, crop box), resize to file size, presets, HEIC/format convert, photo compress, PDF compress, page organizer, rotate. | v0.5 — covers the core asks. |
| **3. Family features & polish** (≈2 wks) | Family profiles, saved custom presets, favorites, print sheet, metadata stripping, batch rename, protect/unlock, watermark/page numbers, sign; onboarding tour; accessibility pass (keyboard nav, screen reader labels, large-text mode). | v1.0 |
| **4. Packaging & distribution** (parallel with 3) | Code signing (Apple Developer ID + notarization, Windows signing cert), installers (`.dmg`, `.msi`/`.exe`, `.AppImage`/`.deb`), auto-update, crash log (local, opt-in sharing). | Installable by non-technical family members. |
| **5. Extras** | OCR, background-to-white, scan cleaner, QR maker, more tools via the plug-in pattern. | v1.x |

---

## 6. Quality & testing

- **Rust unit tests** per operation, using fixture files: encrypted PDFs, huge PDFs (500+ pages), scanned PDFs, broken/malformed PDFs, CMYK & 16-bit images, HEIC, rotated EXIF photos, transparent PNGs.
- **Golden-output tests**: page counts, dimensions, DPI metadata, "file < target KB" assertions.
- **UI tests**: Playwright against the Vite dev build for the main flows (drop → options → Go → output).
- **Performance budgets**: merge 10 × 50-page PDFs < 3 s; resize 100 photos < 10 s on a mid-range laptop; app start < 1 s.
- **CI**: GitHub Actions matrix (windows-latest, macos-latest, ubuntu-latest) → lint, test, build signed artifacts on tags.

---

## 7. Risks & decisions to watch

| Risk | Mitigation |
|---|---|
| PDF compression quality varies a lot by file | Show before/after size + preview of page 1; never replace the original; offer 3 clear presets. |
| HEIC decoding licensing/availability per OS | Use libheif (LGPL, dynamically linked) or OS-native decoders (macOS ImageIO, Windows WIC). |
| Ghostscript is AGPL | Keep it optional; default path uses pdfium + our own image re-encoding. |
| Code-signing costs | Apple Developer ($99/yr) and a Windows certificate are needed to avoid scary "unknown app" warnings for family members. For private family use, unsigned builds work with a one-time "allow" step. |
| Large files / memory | Stream page-by-page; process in worker threads; cap thumbnail resolution. |

---

## 8. Open questions

1. Which operating systems does the family use (Windows, Mac, both)? This decides which platform we polish and sign first.
2. Is this only for your family, or might you share/sell it later? (Affects licensing choices such as Ghostscript, and code signing.)
3. Any languages besides English needed in the UI (e.g. Hindi)?
4. Which photo presets matter most to you (specific passport/visa/exam forms)?
