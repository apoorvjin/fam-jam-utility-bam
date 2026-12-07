# Desktop photo/image utilities competing with Fam Jam Utility Bam (as of Dec 2026)

Method note: direct page fetches to vendor sites (learn.microsoft.com, irfanview.com, xnview.com, faststone.org) were blocked in this research session's network, so the findings below come from web-search result summaries and snippets of those official pages plus reviews. Anything marked "(unverified, background knowledge)" did not come from a source found in this session and should be checked before publishing. Per-product coverage grids for Fam Jam's features are in the "Inferences" sections and are partly built from background knowledge.

## Q1. Which tools can resize directly to mm/cm/inches at a chosen dpi, and which can hit a KB target (min AND max)?

### Takeaway
Physical-unit resizing is common: PowerToys Image Resizer (cm/in), macOS Preview (in/cm with resolution), plus IrfanView/XnConvert/FastStone/GIMP (unverified detail). A **maximum** KB target exists in Caesium (GUI, since 2.5.0), the Caesium CLI and ImageMagick (`jpeg:extent`, JPEG only, best effort). I found **no mainstream desktop tool with a min AND max KB window** (e.g. 20–50 KB for exam forms); they all aim for "at most N". That window, combined with mm-at-dpi sizing and exam presets in one flow, looks like Fam Jam's clearest difference.

### Cited Findings
- PowerToys Image Resizer (free, Microsoft, Windows only): size units are centimeters, inches, percent or pixels. Each preset can be Fill, Fit or Stretch, and width/height can be swapped to match portrait/landscape — [Microsoft Learn: Image Resizer](https://learn.microsoft.com/en-us/windows/powertoys/image-resizer); [PowerToys docs mirror](https://microsoft.github.io/PowerToys/modules/imageresizer/)
- PowerToys presets are editable, and the same units are available in custom presets — [Windows Report guide](https://windowsreport.com/how-to-easily-resize-images-using-powertoys-on-windows-10-to-save-time/)
- macOS Preview "Adjust Size" takes percent, pixels, inches or cm plus a Resolution (pixels/inch) field. With "Resample image" off it changes print size/ppi without changing pixels — [Mac Observer](https://www.macobserver.com/?p=496628); [Apple Preview guide](https://support.apple.com/pa-in/guide/preview/crop-resize-or-rotate-an-image-prvw2015/11.0/mac/14.0)
- Preview quirks: users report the resolution reverting to 72 ppi after saving (Big Sur), and resizing HEIC appearing to work but not changing the file — [Apple Community thread](https://discussions.apple.com/thread/252040806)
- Preview Export lets you choose JPEG/HEIC quality (slider), but there is **no target file size** — [MacMost](https://macmost.com/crop-resize-and-export-an-image-with-preview.html)
- Caesium Image Compressor 2.5.0 (Aug 2023) added "compress selecting a maximum output size instead of a set quality" — [Softpedia changelog](https://www.softpedia.com/progChangelog/Caesium-Changelog-165234.html)
- The Caesium CLI `--max-size` "attempts to compress the image to the nearest size in bytes without exceeding it" — [caesium-clt USAGE.md](https://raw.githubusercontent.com/Lymphatus/caesium-clt/main/docs/USAGE.md)
- libcaesium hits the target by iteration: about 2% tolerance, up to 10 tries, and it can return the smallest result if the target can't be reached. So this is a **max only**, with no minimum — [libcaesium docs.rs](https://docs.rs/libcaesium/0.20.2/src/caesium/lib.rs.html)
- Latest Caesium GUI release seen: v2.7.0 (advanced import dialog with filename/size filters, delete-original option, TIFF support) — [GitHub releases](https://www.github.com/Lymphatus/caesium-image-compressor/releases)
- ImageMagick `-define jpeg:extent=` caps JPEG file size (since 6.5.8-1). It is best effort: a 10 KB target produced 15.2 KB in one forum case — [ImageMagick forum](https://download.imagemagick.org/discourse-server/viewtopic.php?p=61375)
- Converseen (free, ImageMagick-based GUI): batch resize with a choice of resampling filter and aspect lock. 0.15.0.0 (July 2025) shows image size and DPI in the file list, but no source confirmed an output-DPI or target-KB setting — [UbuntuHandbook](https://ubuntuhandbook.org/index.php/2025/07/converseen-revert-check-theme/); [GitHub](https://github.com/Faster3ck/Converseen)
- Microsoft's own community answers for "compress under 100 KB" send users to third-party/online tools, which shows Windows has no built-in KB targeting — [Microsoft Tech Community](https://techcommunity.microsoft.com/discussions/windows10space/how-can-i-compress-image-size-under-100kb-without-losing-quality/4527409/replies/4527416)
- Online "reduce image size in KB" tools exist (e.g. Cloudinary, W3Schools), but they run in the browser and are often upload-based — [Cloudinary tool](https://cloudinary.com/tools/reduce-image-size-in-kb); [W3Schools tool](https://www.w3schools.com/tools/tool_image_compress.php)

### Inferences
- Physical units at dpi, per tool (unverified, background knowledge): IrfanView "Resize/Resample" accepts cm/inches with a DPI field (yes). XnConvert's Resize action has cm/inch units plus a "Set DPI"/resolution option (yes). FastStone Photo Resizer resizes in pixels/percent and print size in inches/cm at a dpi (likely yes). GIMP "Scale Image"/"Print Size" support mm/in at ppi (yes, single image). Squoosh, Caesium and Windows Photos are pixel/percent only (no). digiKam Batch Queue Manager resizes in pixels; print-size handling is uncertain.
- Max-KB targets (unverified, background knowledge): XnView MP/XnConvert have no KB target. IrfanView's JPEG save dialog has a "set file size" option in some versions (unverified — check). Squoosh is quality-only.
- Nobody found offers a **floor** (minimum KB). Exam portals in India and similar markets often reject files that are *too small* as well as too large, so Fam Jam's min+max window is a real differentiator. Pair it with ready-made exam/passport presets.

### Gaps
- Could not open the IrfanView, XnConvert or FastStone dialogs/docs to confirm unit/DPI and KB options (vendor sites blocked).
- Could not confirm whether the Caesium GUI accepts KB, MB or a percentage for "max size".

## Q2. Which handle HEIC natively and for free on Windows/Linux?

### Takeaway
On Windows, HEIC is often *not* free out of the box. The Microsoft HEIF Image Extension is free, but the HEVC Video Extensions needed for most iPhone HEICs cost about $0.99. Apps that bundle libheif get around this: XnView MP/XnConvert by vendor claim, likely also ImageMagick/Converseen, GIMP, digiKam and ExifCleaner/ExifTool for metadata. macOS reads and writes HEIC natively in Preview/Photos.

### Cited Findings
- Windows: "HEIF Image Extensions" is free in the Microsoft Store, but iPhone .HEIC also needs "HEVC Video Extensions" ($0.99; other reports say $1.45). A free OEM version exists but is hard to get — [Microsoft Support](https://support.microsoft.com/help/4494024); [Windows Latest, Jul 2025](https://windowslatest.com/2025/07/16/can-you-get-hevc-codec-for-free-on-windows-11); [Tom's Hardware](https://www.tomshardware.com/news/how-to-open-heic-file,36733.html)
- XnView MP/XnSoft say they read and write HEIC/HEIF on Windows, macOS and Linux "with no plugin or external codec required in most cases" — [XnView HEIC viewer page](https://www.xnview.com/en/heic-viewer/)
- But the XnView forum shows Linux users needing `libheif`/`libheif-dev`, Flatpak builds not finding the library, and older Windows reports (2020–21) of the HEIF plugin failing — [XnView forum: HEIF/HEIC on Linux](https://newsgroup.xnview.com/viewtopic.php?p=194872); [Some HEIC images on Linux work, some don't](https://newsgroup.xnview.com/viewtopic.php?p=183746)
- IrfanView handles HEIC via its plugins pack, and recent changelogs mention "improved support for EXIF data in HEIC and CR3 files". IrfanView 4.70 updated several plugins — [Neowin: IrfanView 4.70](https://www.neowin.net/software/irfanview-470-updated-exif-support--bug-fixes-in-plugins/); [IrfanView plugins page](https://www.irfanview.com/plugins.htm)
- A standalone libheif Windows binary project exists (used by some tools) — [GitHub pphh77/libheif-Windowsbinary](https://github.com/pphh77/libheif-Windowsbinary/releases)
- macOS Preview exports to HEIC or JPEG with a quality slider — [MacMost](https://macmost.com/crop-resize-and-export-an-image-with-preview.html)

### Inferences
- Unverified, background knowledge:
  - iMazing HEIC Converter (Win/Mac): free, offline, converts HEIC to JPG/PNG with an option to keep or strip EXIF. Conversion only, no resizing.
  - CopyTrans HEIC for Windows: free for home use and paid for business. Adds a shell/Explorer HEIC codec plus right-click "Convert to JPEG".
  - GIMP 2.10/3.x and digiKam 8.x use libheif, and on Linux they depend on distro packages.
  - ImageMagick HEIC support depends on build delegates.
  - Squoosh decodes only what the browser can decode, so no HEIC in Chrome/Firefox on Windows (Safari can).
  - Windows Photos can open HEIC only with the extensions above.
- Fam Jam's free HEIC conversion on all three OSes, with no Store add-on, beats Windows' built-in path for non-technical users. Highlight "no $0.99 codec needed" if Fam Jam bundles its own decoder.

### Gaps
- Could not confirm whether IrfanView's HEIC plugin bundles its own decoder or relies on the Windows codecs.
- No current 2026 confirmation of the iMazing/CopyTrans HEIC terms (sites not searched within budget).

## Q3. Which remove GPS/EXIF losslessly?

### Takeaway
ExifTool-based tools (ExifCleaner, ExifToolGui) strip metadata without re-encoding. Apple Photos strips location per share (iOS) or globally (macOS setting) on the exported copy. Most batch converters (XnConvert, IrfanView, PowerToys) remove metadata only as part of a re-encode, so it is lossy for JPEG.

### Cited Findings
- ExifCleaner (szTheory, free/open-source Electron app for Win/macOS/Linux): it relies on ExifTool's writer support, and the wiki has a per-format table of what can be guaranteed. Some formats' structure prevents a guarantee of irreversible removal — [ExifCleaner GitHub](https://github.com/szTheory/exifcleaner); [wiki](https://github.com/szTheory/exifcleaner/wiki)
- ExifCleaner is still maintained: v4.7.0 moved to Electron 44 and dropped 32-bit Windows and macOS 12, and v4.8.0 is out (contents unconfirmed) — [newreleases v4.7.0](https://newreleases.io/project/github/szTheory/exifcleaner/release/v4.7.0); [v4.8.0](https://newreleases.io/project/github/szTheory/exifcleaner/release/v4.8.0)
- ExifToolGui (Frank Bijnen fork, Windows) is a GUI over ExifTool — [GitHub FrankBijnen/ExifToolGui](https://github.com/FrankBijnen/ExifToolGui/)
- Apple iPhone/iPad: Share sheet > Options > turn off Location, per share. The setting is not remembered and there is no global switch on iOS — [Apple Personal Safety guide](https://support.apple.com/guide/personal-safety/ips0d7a5df82); [Intego](https://www.intego.com/mac-security-blog/how-to-remove-gps-location-data-from-photos-on-iphone-or-mac)
- Mac Photos: global setting Photos > Settings > General > uncheck "Include location information" for shared items. Image > Location > Hide Location hides it in the library. Preview handles files outside the library — [Intego](https://www.intego.com/mac-security-blog/how-to-remove-gps-location-data-from-photos-on-iphone-or-mac); [Apple guide](https://support.apple.com/en-au/guide/personal-safety/ips0d7a5df82)
- On macOS 15.5, a user reports the Share button offers no per-photo location option — [Apple Discussions](https://discussions-jp-prz.apple.com/thread/256094663)

### Inferences
- Unverified, background knowledge:
  - IrfanView has lossless JPEG operations (plugin) and can strip EXIF/IPTC/comments without re-encoding.
  - XnView MP has a "Clean metadata" function that can work losslessly on JPEG.
  - PowerToys Image Resizer always re-encodes and has a "remove metadata" toggle.
  - Windows File Explorer "Properties > Details > Remove Properties and Personal Information" can strip EXIF from JPEGs for free. It is clunky and not batch-friendly for families.
  - digiKam can edit/remove GPS via its Geolocation editor.
- Fam Jam's lossless GPS/EXIF strip on all three OSes, inside a family-friendly app, overlaps with ExifCleaner (free, drag-and-drop, also simple). ExifCleaner is the most direct single-feature rival.

### Gaps
- ExifCleaner's per-format guarantee table (HEIC row) was not visible. Not confirmed whether its HEIC removal is guaranteed.

## Q4. Free vs paid licensing (2026)

### Takeaway
Most of the classic Windows tools are "free for home, paid for business". That suits Fam Jam's family audience, but a business user of IrfanView, XnView or FastStone owes a license. The truly free options are PowerToys, ImageMagick, Converseen, Caesium, Squoosh, ExifCleaner, GIMP, digiKam and Upscayl (open source), plus the built-in OS apps.

### Cited Findings
- IrfanView: freeware for private, non-commercial use, and companies must register/buy. The official price is US$18 / EUR 15 per single license (Capterra lists US$12, a conflict). Current version is 4.70 — [IrfanView EULA](https://www.irfanview.net/eula.htm); [Capterra](https://www.capterra.com/p/229512/IrfanView/); [PortableApps 4.70](https://portableapps.com/node/78604)
- XnConvert: freeware for private, educational or non-profit use, and company use requires a license. XnView MP is free for private/educational use, with a single company license at 29 €. The listed version was XnView MP 1.12.2 at search time (Neowin also lists 1.9.3, so version numbering is uncertain) — [XnConvert donation/license page](https://www.xnview.com/xnconvert_donation.html); [XnView MP page](https://www.xnview.com/en/xnview-mp/); [Neowin](https://www.neowin.net/software/xnview-mp-193/)
- FastStone Photo Resizer: free for personal/educational use. Commercial use is $19.95 per user, a lifetime license with free upgrades, plus volume tiers. v4.5 is dated 2025-12-29. Windows only — [FastStone order page](https://faststone.org/order.htm); [PayPal order](https://www.faststone.org/OrderFSPR.htm); [download page](https://www.faststone.org/FSResizerDownload.htm)
- FastStone Image Viewer is sold separately with a lifetime license, and is likewise free for home use — [FastStone Image Viewer order](https://www.faststone.org/OrderFSIV.htm)
- Advanced Renamer: free for personal use, with a commercial license required for business, government or non-profit use (price not captured). Can use metadata such as date/time, dimensions and camera model in names (third-party description) — [Advanced Renamer license](https://advancedrenamer.com/license); [AlternativeTo](https://alternativeto.net/software/advanced-renamer/about)
- Bulk Rename Utility: commercial license US$92.95 for 1 computer, $63.95 each for 2–5, $49.95 each for 6+ (free for private use per vendor) — [Bulk Rename Utility Buy](https://www.bulkrenameutility.co.uk/Buy.php?from=bru)
- Upscayl: free, open-source (AGPL-3.0) AI upscaler for Win/macOS/Linux. Runs locally with no watermark, account or limit. Needs a Vulkan GPU (no CPU mode). A paid "Upscayl Cloud" exists separately — [upscayl.org](https://upscayl.org/); [Tom's Guide](https://www.tomsguide.com/ai/ai-image-video/how-to-use-ai-to-upscale-your-images-for-free)
- Squoosh: free, open-source Google Chrome Labs PWA. Works offline after the first visit, though one test found some codecs (OxiPNG) failing offline. Uses Google Analytics, including before/after sizes — [GitHub GoogleChromeLabs/squoosh](https://github.com/GoogleChromeLabs/squoosh); [Transloadit devtips](https://transloadit.com/devtips/optimize-images-in-browsers-with-squoosh-and-webassembly/)
- Windows HEVC codec: $0.99 add-on (see Q2) — [Microsoft Support](https://support.microsoft.com/help/4494024)

### Inferences
- Unverified, background knowledge:
  - PowerToys is free/MIT and Windows 10/11 only.
  - ImageMagick (Apache-2-style license), Converseen (GPL), Caesium (GPL), GIMP (GPL) and digiKam (GPL) are free on all three OSes. Caesium and Converseen also run on Mac.
  - PowerRename (part of PowerToys) is free and supports regex plus `$YYYY`-style date variables. These come from the *file creation date*, not EXIF date taken.
  - Photopea is free and ad-supported, with a Premium tier around $5/month. It runs in the browser but processes locally.
  - Canva is freemium (Pro around $15/month). Its online uploads include background remover (Pro) and resizing.
  - iMazing HEIC Converter is free. CopyTrans HEIC is free for private use.
- Many "free" Windows classics carry a commercial-use catch. Fam Jam can market "free for everyone, any use" if that is its license.

### Gaps
- Advanced Renamer commercial price not captured. Current 2026 Photopea/Canva pricing not verified this session.

## Q5. Per-product coverage of Fam Jam features, ease of use, and features Fam Jam lacks

### Takeaway
No single competitor bundles exam-ready KB windows, mm/inch passport presets, a print sheet with cut lines, HEIC conversion, lossless GPS strip and batch rename in a beginner-friendly offline app. Power tools (IrfanView, XnConvert, ImageMagick, digiKam, GIMP) cover most individual features but are hard for non-technical families. Built-in OS apps are easy but shallow. What Fam Jam lacks most is AI features: background removal (Windows Photos, Canva), AI upscaling (Upscayl, Copilot+ Photos), generative erase, plus library organizing, RAW and duplicate finding (digiKam, XnView MP).

### Cited Findings
- Windows Photos (free, built into Windows 10/11): background blur, remove and replace (version 2023.11110.8002.0+), and Generative Erase replacing Spot fix. AI features were extended to Windows 10 and Arm64. Copilot+ PCs add AI upscaling ("Super resolution") — [Microsoft Support: Edit photos](https://support.microsoft.com/en-us/help/27916); [Windows Insider blog](https://blogs.windows.com/windows-insider/2023/09/14/windows-photos-gets-background-blur-search-motion-photo-support-and-other-enhancements/); [MakeTechEasier](https://maketecheasier.com/useful-windows-photos-features); [TechRadar](https://techradar.com/computing/windows/microsoft-brings-one-of-the-google-pixels-best-features-to-windows-11)
- Converseen 0.15.x (2025): Qt6 builds, themes, "invert checked", DPI display, folder-import feedback. Free on Win/Linux (also Snap/AppImage) — [Neowin 0.15.2.6](https://www.neowin.net/software/converseen-01526-1/); [UbuntuHandbook](https://ubuntuhandbook.org/index.php/2025/07/converseen-revert-check-theme/)
- XnView MP supports 500+ formats — [XnView MP](https://www.xnview.com/en/xnview-mp/)
- Upscayl provides local AI upscaling, a Fam Jam gap — [upscayl.org](https://upscayl.org/)
- Mac Photos/Preview handle location stripping on share and resizing with physical units (see Q1/Q3) — [Intego](https://www.intego.com/mac-security-blog/how-to-remove-gps-location-data-from-photos-on-iphone-or-mac)

### Inferences (product grid — largely background knowledge, verify before publishing)
Key: Y = yes, P = partial, N = no.

| Product | Price / license | Platforms | Offline | px/mm/in at dpi | KB target (min/max) | Presets (passport etc.) | HEIC | Lossless GPS strip | Batch rename by EXIF date | Print sheet w/ cut lines | Family ease |
|---|---|---|---|---|---|---|---|---|---|---|---|
| IrfanView 4.70 | Free private; ~$18 commercial | Windows | Y | Y | P (max via JPEG save option, unverified) | N (custom batch settings only) | P (plugin) | Y (plugin, unverified) | Y (batch rename patterns incl. EXIF date $E36867, unverified) | P (Print/thumbnail contact sheet, no passport layout) | Low–medium |
| XnConvert / XnView MP | Free private; 29 € company (MP) | Win/Mac/Linux | Y | Y | N | P (saved presets) | Y (vendor claim; Linux quirks) | P/Y ("clean metadata") | Y | P (contact sheet in MP) | Medium (XnConvert), low (MP) |
| FastStone Photo Resizer 4.5 / Image Viewer | Free home; $19.95 commercial | Windows | Y | P–Y | N | N | P (via Windows codecs, unverified) | N/P | Y (rename with EXIF tags) | P (Viewer print/contact sheet) | Medium |
| ImageMagick (+ Converseen GUI) | Free OSS | Win/Mac/Linux | Y | Y (CLI `-density`, `-units`) | P (max only, JPEG `jpeg:extent`) | N | P (build-dependent) | N (re-encodes; `-strip`) | N | P (`montage` via scripting) | Very low (CLI); medium (Converseen) |
| Caesium 2.7 | Free OSS | Win/Mac/Linux | Y | N (px/% resize) | P (max only) | N | Unverified | P (option to keep/strip metadata on re-encode) | N | N | High |
| Squoosh | Free OSS PWA | Browser | P (offline after first visit) | N | N (quality only) | N | N (browser-dependent) | N | N | N | High (one image at a time) |
| PowerToys Image Resizer / PowerRename | Free | Windows 10/11 | Y | Y (cm/in; dpi not settable, unverified) | N | P (custom size presets) | P (needs Windows codecs) | N (re-encode; metadata toggle) | P (PowerRename date tokens = file dates, unverified) | N | Medium (needs install + settings) |
| Windows Photos | Free built-in | Windows | P (some AI cloud/NPU) | N (px resize only) | N | N | P (needs $0.99 HEVC) | N | N | N (generic print) | High |
| macOS Preview / Photos | Free built-in | macOS | Y | Y (Preview) | N | N | Y | Y-ish (Photos share/export without location) | P (Photos/Finder rename, no EXIF date) | N | High |
| iMazing HEIC Converter | Free | Win/Mac | Y | N | N | N | Y (convert) | P (strip EXIF option, unverified) | N | N | High |
| CopyTrans HEIC | Free home | Windows | Y | N | N | N | Y | N | N | N | High |
| ExifCleaner | Free OSS | Win/Mac/Linux | Y | N | N | N | P | Y | N | N | High |
| ExifToolGui / ExifTool | Free | Win (GUI); all (CLI) | Y | N | N | N | Y | Y | Y (ExifTool rename by DateTimeOriginal) | N | Low |
| Advanced Renamer / Bulk Rename Utility | Free personal; BRU $92.95 commercial | Windows (AR also Mac beta, unverified) | Y | N | N | N | N/A | N | Y | N | Medium / low (BRU dense UI) |
| digiKam 8.x | Free OSS | Win/Mac/Linux | Y | P (Batch Queue) | N | N | Y (libheif) | Y (metadata editor) | Y | P (print creator) | Low |
| GIMP 3.x | Free OSS | Win/Mac/Linux | Y | Y (single image) | N | N | Y | P | N | N | Low |
| Photopea / Canva | Freemium online | Browser | N (Photopea local processing; Canva uploads) | P / P | N | P (Canva templates) | P | N | N | P | Medium / high |
| Upscayl | Free OSS | Win/Mac/Linux | Y | N | N | N | Unverified | N | N | N | High (needs GPU) |

- Features Fam Jam lacks, and who has them:
  - Photo library/organizing: digiKam, XnView MP, Windows Photos, Apple Photos.
  - Filters/retouching: GIMP, Photopea, Canva, Windows Photos, Preview (basic).
  - Background removal: Windows Photos, Canva (Pro), Photopea (magic tools); macOS can "lift subject" (unverified).
  - AI upscaling: Upscayl, Copilot+ Windows Photos.
  - RAW support: digiKam, XnView MP, IrfanView (plugins), FastStone.
  - Duplicate finder: digiKam, XnView MP (unverified).
  - Slideshows: IrfanView, FastStone Viewer, XnView MP, Photos apps.
  - Watermarking: XnConvert, FastStone Resizer, IrfanView batch.
  - Batch scripting: ImageMagick, ExifTool, IrfanView CLI.
  - Cloud sync: Apple Photos (iCloud), Windows Photos (OneDrive), Canva.
- Passport/ID photo print sheets with cut lines on 4×6/5×7/A4/Letter don't appear in any mainstream general-purpose tool above. That niche is held by dedicated (often paid) "passport photo maker" apps and online services, which I did not survey here.

### Gaps
- Most grid cells for IrfanView, XnConvert, FastStone, digiKam, GIMP, iMazing, CopyTrans and PowerRename are from background knowledge, not sources fetched this session, because vendor sites were blocked. Verify before publishing.
- Did not survey dedicated passport-photo desktop apps (e.g. paid ID-photo makers), the closest rivals for the print-sheet feature, and found no data on new 2026 entrants beyond Upscayl.
- Did not find whether Windows Photos' AI features run fully on-device or need a Microsoft account/cloud.
