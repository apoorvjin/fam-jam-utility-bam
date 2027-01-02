# Fam Jam Utility Bam: every feature, screenshotted

All screenshots come from the real desktop app on Linux, taken by the end-to-end test (`tests/e2e/run.sh`). The test loads real files into each tool, runs it, and checks the files it saves. Each tool is shown with files loaded (left) and after running (right).

## Getting started

| First launch | Home |
|---|---|
| ![](screenshots/00-welcome.png) | ![](screenshots/01-home-empty.png) |
| **Drop files on Home: matching tools are suggested** | **Ctrl+K command palette** |
| ![](screenshots/02-home-drop-pdfs.png) | ![](screenshots/03-command-palette.png) |
| **PDF tools** | **Photo tools** |
| ![](screenshots/04-pdf-tools.png) | ![](screenshots/05-photo-tools.png) |

## PDF tools

### Merge PDFs

Two PDFs joined in the order shown, with bookmarks. Each file can use only some of its pages.

| Loaded | Done |
|---|---|
| ![](screenshots/10-pdf-merge.png) | ![](screenshots/10-pdf-merge-done.png) |

### Split PDF

Split by ranges (`1-2, 3-6`), pick pages, every N pages, or one file per page.

| Loaded | Done |
|---|---|
| ![](screenshots/11-pdf-split.png) | ![](screenshots/11-pdf-split-done.png) |

### Compress PDF

The 6-page tax PDF went from 430 KB to 120 KB (72% smaller). Light, balanced and strong levels, a grayscale option and a target size are available.

| Loaded | Done |
|---|---|
| ![](screenshots/12-pdf-compress.png) | ![](screenshots/12-pdf-compress-done.png) |

### PDF to images

Each page saved as a JPG or PNG at the chosen quality.

| Loaded | Done |
|---|---|
| ![](screenshots/13-pdf-to-images.png) | ![](screenshots/13-pdf-to-images-done.png) |

### Photos to PDF

Phone scans become one PDF. Sideways phone photos are turned upright automatically. Page sizes: A4, Letter or the photo's own size.

| Loaded | Done |
|---|---|
| ![](screenshots/14-photos-to-pdf.png) | ![](screenshots/14-photos-to-pdf-done.png) |

### Organize pages

A thumbnail grid: drag to reorder, and turn, copy or delete pages. Page 2 was deleted here.

| Loaded | Done |
|---|---|
| ![](screenshots/15-pdf-organize.png) | ![](screenshots/15-pdf-organize-done.png) |

### Rotate PDF

Turn all pages or only some (here page 2 goes upside down).

| Loaded | Done |
|---|---|
| ![](screenshots/16-pdf-rotate.png) | ![](screenshots/16-pdf-rotate-done.png) |

### Add password

AES-256 encryption, with options to allow printing and copying.

| Loaded | Done |
|---|---|
| ![](screenshots/17-pdf-protect.png) | ![](screenshots/17-pdf-protect-done.png) |

### Remove password

A wrong password is rejected in the list (first image). The right one unlocks the file.

| Loaded | Done |
|---|---|
| ![](screenshots/18-pdf-unlock.png) ![](screenshots/18-pdf-unlock-wrong-password.png) | ![](screenshots/18-pdf-unlock-done.png) |

### Watermark

Text stamp with live preview: size, see-through level, angle, colour, position and pages.

| Loaded | Done |
|---|---|
| ![](screenshots/19-pdf-watermark.png) | ![](screenshots/19-pdf-watermark-done.png) |

### Page numbers

"Page 1 of 10" style, with 9 positions, a start number and an option to skip the cover page.

| Loaded | Done |
|---|---|
| ![](screenshots/20-pdf-page-numbers.png) | ![](screenshots/20-pdf-page-numbers-done.png) |

### Sign PDF

Pick or drop a photo of your signature. The paper is made see-through and the signature goes on the last page by default.

| Loaded | Done |
|---|---|
| ![](screenshots/21-pdf-sign.png) | ![](screenshots/21-pdf-sign-done.png) |

## Photo tools

### Resize photo: passport preset

35×45 mm at 300 dpi = 413×531 px, with a crop box and a face guide.

| Loaded | Done |
|---|---|
| ![](screenshots/30-photo-resize-passport.png) | ![](screenshots/30-photo-resize-passport-done.png) |

### Resize photo: exam form preset

200×230 px kept between 20 and 50 KB (the result was 25 KB).

| Loaded | Done |
|---|---|
| ![](screenshots/31-photo-resize-exam.png) | ![](screenshots/31-photo-resize-exam-done.png) |

### Compress photos

Here 411 KB became 201 KB. Choose a quality, or a size like 200 KB, and optionally shrink very large photos.

| Loaded | Done |
|---|---|
| ![](screenshots/32-photo-compress.png) | ![](screenshots/32-photo-compress-done.png) |

### Convert photos (iPhone HEIC)

HEIC to JPG, PNG or WebP. Results are saved next to the original HEIC.

| Loaded | Done |
|---|---|
| ![](screenshots/33-photo-convert-heic.png) | ![](screenshots/33-photo-convert-heic-done.png) |

### Crop & rotate

Turn, mirror, flip and crop with fixed shapes (1:1, 4:3…).

| Loaded | Done |
|---|---|
| ![](screenshots/34-photo-edit.png) | ![](screenshots/34-photo-edit-done.png) |

### Passport photo sheet

Six 35×45 mm photos on a 4×6 in print, with cut lines.

| Loaded | Done |
|---|---|
| ![](screenshots/35-photo-print-sheet.png) | ![](screenshots/35-photo-print-sheet-done.png) |

### Remove location

Removes GPS, camera and date details without losing JPG or PNG quality.

| Loaded | Done |
|---|---|
| ![](screenshots/36-photo-remove-location.png) | ![](screenshots/36-photo-remove-location-done.png) |

### Rename photos

Patterns like `Goa_2026_{n}`, ordered by date taken. Makes renamed copies or renames the originals.

| Loaded | Done |
|---|---|
| ![](screenshots/37-photo-rename.png) | ![](screenshots/37-photo-rename-done.png) |

## Family calendar

A month calendar sits in the left pane, and the full calendar opens from it. Imports and exports of `.ics` files always **update** rather than duplicate or overwrite.

| Calendar with events (left pane shows the month and what's next) | Adding a yearly birthday |
|---|---|
| ![](screenshots/58-calendar-month.png) | ![](screenshots/51-calendar-new-event.png) |
| **Importing a school calendar: 4 added** | **Importing its changed version: 1 added, 1 updated, 3 unchanged (with undo)** |
| ![](screenshots/53-calendar-import.png) | ![](screenshots/54-calendar-import-update.png) |
| **Exporting into an existing file: 7 added, 1 kept from the file** | **After deleting an event here: 1 removed from the file** |
| ![](screenshots/55-calendar-export-update.png) | ![](screenshots/56-calendar-export-removed.png) |
| **Home: Coming up** | **A day's events** |
| ![](screenshots/57-home-coming-up.png) | ![](screenshots/52-calendar-day.png) |

### Calendar upgrades

| Birthdays from a contacts file (and a bill on its due day) | Holiday packs |
|---|---|
| ![](screenshots/67-calendar-birthdays.png) | ![](screenshots/68-calendar-holidays.png) |
| **Print a month, week or year as PDF** | |
| ![](screenshots/69-calendar-print.png) | |

## Create: QR codes, barcodes and resumes

| QR code maker | Barcode maker |
|---|---|
| ![](screenshots/60-qr-maker.png) | ![](screenshots/61-barcode-maker.png) |

| Resume builder (live preview, checks on the right) |
|---|
| ![](screenshots/62-resume-builder.png) |

## Invites

| Choose an occasion | Click the words to change them |
|---|---|
| ![](screenshots/70-invites.png) | ![](screenshots/71-invite-words.png) |
| **Designs, colours, shape and lettering** | **Photo and stickers** |
| ![](screenshots/72-invite-design.png) | ![](screenshots/73-invite-photo.png) |
| **Guest list with replies and a head count** | **Send, print and add to the calendar** |
| ![](screenshots/74-invite-guests.png) | ![](screenshots/75-invite-send.png) |
| **Cards already made** | **A greeting in Hindi** |
| ![](screenshots/76-invites-my-cards.png) | ![](screenshots/77-wish-diwali-hindi.png) |
| **Designs by style and colour** | **Your own colours** |
| ![](screenshots/78-invites-by-style-and-colour.png) | ![](screenshots/79-invite-own-colours.png) |

| A photo as the whole card, or a card finished in another app |
|---|
| ![](screenshots/80-invite-photo-card.png) |

| All 119 designs, each in the first of its colour schemes |
|---|
| ![](screenshots/81-invite-all-designs.jpg) |

## Video Create

Reels from your own photos and clips, cut to the beat of a song.

| Start from a folder, files or the calendar | The photos of a calendar event |
|---|---|
| ![](screenshots/82-video-home.png) | ![](screenshots/83-video-event.png) |
| **The best moments, already arranged** | **Your own song: the beat is found for you** |
| ![](screenshots/84-video-clips.png) | ![](screenshots/86-video-music.png) |
| **Change or swap a clip** | **Titles and stickers** |
| ![](screenshots/87-video-edit-clip.png) | ![](screenshots/88-video-titles.png) |
| **Save it** | **A YouTube song: tap along** |
| ![](screenshots/89-video-finish.png) | ![](screenshots/90-video-youtube.png) |
| **Then add the song in Instagram** | **My videos** |
| ![](screenshots/91-video-instagram-steps.png) | ![](screenshots/92-video-my-videos.png) |

The YouTube pictures were taken without the internet, so they show what happens when YouTube's player can't load.

## Bills & renewals

| No bills yet | Adding a bill |
|---|---|
| ![](screenshots/63-bills-empty.png) | ![](screenshots/64-bills-editor.png) |
| **The list, with what's due** | **After marking it paid** |
| ![](screenshots/65-bills-list.png) | ![](screenshots/66-bills-paid.png) |

Bills also appear on the calendar, with reminders.

## Recent, family members and themes

| Recent (everything you've made) | Home after a day's work |
|---|---|
| ![](screenshots/40-recent.png) | ![](screenshots/41-home-after-work.png) |
| **Settings: family members, where results go, theme** | **Light theme** |
| ![](screenshots/42-settings-dark.png) | ![](screenshots/43-settings-light.png) |
| **Home (light)** | **Merge (light)** |
| ![](screenshots/44-home-light.png) | ![](screenshots/45-merge-light.png) |
