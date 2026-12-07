# Free / Open-Source / Freemium Desktop PDF Toolkits (competitors to Fam Jam Utility Bam), state as of Dec 2026

Research note: Direct fetches of several vendor sites were blocked in this research environment (tools.pdf24.org, pdfsam.org, pdfgear.com, docs.stirlingpdf.com were unresolvable). Many facts therefore come from search-result snippets of official pages, review sites and download portals. Confidence is flagged where it matters. Fam Jam features referenced below: Merge(M), Split(S), Compress incl. target size/grayscale(C), PDF->images(P2I), images->PDF(I2P), Organize visually(O), Rotate(R), Password add/remove(PW), Text watermark(WM), Page numbers(PN), Signature image(SIG).

## Q1. Product fact sheets (version, price/license, platforms, offline, Fam Jam feature coverage, features Fam Jam lacks)

### Takeaway
The strongest direct competitors on "free + offline + broad toolbox" are PDF24 Creator (Windows only), Stirling-PDF (open-core, cross-platform desktop app since v2, but some heavy tools need a server), and PDFgear (free closed-source, Win/Mac/mobile, AI needs cloud). PDFsam Basic and PDF Arranger are free/open-source and cross-platform but narrow (page operations only). Sejda, Smallpdf, iLovePDF and PDF-XChange are freemium with task caps, trials or watermarks on Pro features.

### Cited Findings

**PDF24 Creator (Geek Software GmbH)**
- Version: official download page lists latest 11.30.1 (2026-04-21); Wikipedia lists 11.30.1 / April 24, 2026. A Gizmodo download listing shows 11.36.1 dated 11/27/26, which could not be verified against the official changelog — [PDF24](https://tools.pdf24.org/en/creator); [Wikipedia](https://en.wikipedia.org/wiki/PDF24_Creator); [Gizmodo](https://gizmodo.com/download/pdf24-creator); [changelog](https://creator.pdf24.org/changelog)
- 11.30.1 reportedly added a PDF Form Editor to the toolbox — [PC-WELT](https://www.pcwelt.de/article/1135912/pdf-tool-pdf-24-creator.html)
- Price: free for private and commercial use, no license required — [PDF24](https://tools.pdf24.org/en/creator); [TechRadar review](https://www.techradar.com/reviews/pdf24-creator)
- Platform: Windows 10/11 only; no macOS/Linux desktop app (the same tools exist as a web service at tools.pdf24.org) — [PDF24](https://tools.pdf24.org/en/creator); [Microsoft Store](https://apps.microsoft.com/detail/xpfd51h3vqzfm0?hl=en-US)
- Offline: vendor says files stay on your PC and are not uploaded; PC-WELT says all functions of the installed software run offline except fax sending. One AlternativeTo commenter claims only basic functions are offline (anecdotal, conflicts with vendor) — [PDF24](https://tools.pdf24.org/en/creator); [PC-WELT](https://www.pcwelt.de/?p=1203881); [AlternativeTo](https://alternativeto.net/software/pdf24-creator/about/)
- Features: overlays, page numbers, compare PDFs, protect documents; compress and sign are among bundled tools; watermark is listed — [TechRadar](https://www.techradar.com/reviews/pdf24-creator); [Microsoft Store](https://apps.microsoft.com/detail/xpfd51h3vqzfm0?hl=en-US); [SourceForge](https://sourceforge.net/software/product/PDF24/)
- Weaknesses noted: slow support with no priority; one user says optimization is poor for scanned books — [TechRadar](https://www.techradar.com/reviews/pdf24-creator); [AlternativeTo](https://alternativeto.net/software/pdf24-creator/about/)
- Fam Jam coverage: M yes, S yes, C yes (target-size not confirmed), P2I/I2P yes (not individually confirmed in sources this round), O yes, R yes, PW yes, WM yes, PN yes, SIG yes (sign tool). Extras Fam Jam lacks: compare, form editor, virtual PDF printer, OCR (see Gaps).

**PDFsam (Basic / Visual / Enhanced) by Sober Lemur**
- Basic version: 6.0.0 line began March 31, 2026 (new SAMBox/Sejda engines); 6.0.1 May 1, 2026; later point releases 6.0.6 (Brotli decoding), 6.0.9 (JDK/engine update), 6.0.10 (drag-and-drop sort fix). Release dates from third-party sites conflict — [Adaptiva](https://adaptiva.com/patch-library/1000000018_patch_for_pdfsam_basic_x64); [PC-WELT](https://www.pcwelt.de/article/1140237/pdf_sam.html); [PDFsam blog](https://blog.pdfsam.org/); [BornCity](https://borncity.com/news/pdfsam-basic-6-0-10-update-behebt-fehler-bei-der-drag-and-drop-sortierung/)
- Basic: free and open source, free for company use; does split, merge, extract, rotate, mix by typing page numbers/ranges (no thumbnails) — [PDFsam FAQ](https://pdfsam.org/faq/); [pdfsam.org](https://pdfsam.org/)
- Visual: thumbnail-based, 25+ tools incl. compress, crop, organize; perpetual or subscription. Enhanced: full editor, OCR, forms, annotations, digital signatures, reader; yearly subscription only; Windows only. Basic and Visual run on Windows/macOS/Linux — [PDFsam FAQ](https://pdfsam.org/faq/)
- Third-party (competitor UPDF) prices: Visual US$34.90/yr or US$59 perpetual; Enhanced US$69/89/129 per year — unverified on pdfsam.org — [UPDF](https://updf.com/knowledge/pdfsam-review/)
- Offline: Basic is a local Java desktop app (see Gaps for explicit vendor statement).
- Fam Jam coverage (Basic): M yes (with bookmarks handling), S yes (very rich: by bookmarks, size, every N), C no in Basic (Visual has compress), P2I no, I2P no, O no-visual (range typing only), R yes, PW no in Basic, WM no, PN no, SIG no. Targets power users comfortable with page ranges.

**Stirling-PDF (Stirling-Tools)**
- GitHub: ~98.3k stars, 9.4k forks; described as "open-core"; 50+ tools incl. edit, merge, split, sign, redact, convert, OCR, compress; no-code pipelines and REST API; runs self-hosted or as a personal desktop app "without sending documents to external services" — [GitHub](https://github.com/Stirling-Tools/Stirling-PDF)
- Version 2.0 was a major redesign — [heise](https://heise.de/-11095732). 2026 desktop releases: v2.4.3 (Jan, desktop fixes), v2.4.6 (Feb, SAML SSO in desktop), v2.7.0 (Mar, window restore, OS notifications), v2.13.0 (June 18, 2026; installers for Windows .msi, macOS .dmg, Linux AppImage/.deb/.rpm). No release after June 2026 found in search — [SourceForge v2.13.0](https://sourceforge.net/projects/stirling-pdf/files/v2.13.0/); [v2.7.0](https://sourceforge.net/projects/stirling-pdf/files/v2.7.0/); [v2.4.3](https://sourceforge.net/projects/stirling-pdf/files/v2.4.3/)
- Offline caveat: desktop app bundles a local backend so basic tools work without internet/account, but per Stirling docs (via search snippet) tools needing server-side processing (OCR, document-format conversions, compression, repair) are not available in pure-desktop mode and need Stirling Cloud sign-in or a self-hosted server — [Stirling docs: Modes and Licensing](https://docs.stirlingpdf.com/Modes%20and%20Licensing) (snippet only; could not fetch)
- Pricing: free tier $0, no card, no time limit; stirling.com Free pitches 60+ tools plus 1,000 monthly (cloud) credits; free self-hosted server capped at 5 users; Server plan listed ~$99/server/month (sources conflict) with SSO and desktop-to-server connection — [stirlingpdf.com/pricing](https://stirlingpdf.com/pricing); [stirling.com/pricing](https://www.stirling.com/pricing); [Paid offerings docs](https://docs.stirlingpdf.com/Paid-Offerings/)
- Compress to target size: yes — user sets e.g. 25MB and tool auto-adjusts optimize level (`expectedOutputSize`) — [Stirling docs: Compress](https://docs.stirlingpdf.com/Functionality/Compress/); [BentoPDF issue quoting code](https://github-users.yhajoa.workers.dev/alam00000/bentopdf/issues/704)
- Fam Jam coverage: essentially all (M, S, C incl. target size, P2I, I2P, O, R, PW, WM, PN, add image/stamp/signature) — page-level list from training knowledge, GitHub page only confirms merge/split/sign/compress. Extras Fam Jam lacks: OCR, redaction, office conversion, pipelines/automation, REST API, compare, PDF/A, multi-user server. Target: power users / IT admins self-hosting; desktop app broadens to individuals.

**PDFgear**
- Price: one edition at $0 (G2); "no premium tier that unlocks features"; vendor says most features remain free but some advanced options may become paid with advance notice — [G2](https://www.g2.com/products/pdfgear/pricing); [Gizmodo](https://gizmodo.com/download/pdfgear)
- Free without watermarks or mandatory accounts — [Wikipedia](https://en.wikipedia.org/wiki/PDFgear)
- Platforms: Windows, macOS, iOS, Android (no Linux) — [PCWorld review](https://www.pcworld.com/article/3302187/pdfgear-review.html); [Gizmodo](https://gizmodo.com/download/pdfgear)
- Offline: vendor states desktop conversion, merge, split, compression processed locally; AI and some mobile tasks use encrypted server processing. AI copilot is ChatGPT-powered (summaries, Q&A, commands) — [Gizmodo](https://gizmodo.com/download/pdfgear); [PCWorld](https://www.pcworld.com/article/3302187/pdfgear-review.html)
- Signing: type/draw/upload basic signatures in desktop; formal e-sign via separate web service eSignGear — [Gizmodo](https://gizmodo.com/download/pdfgear)
- Not open source (excluded from open-source lists for that reason) — [roundup via search](https://www.guru99.com/open-source-pdf-editors.html)
- Fam Jam coverage: M, S, C, R, O (insert/rotate/crop/delete/extract), SIG yes; PW yes (via copilot/commands); WM/PN not confirmed in sources this round. Extras: text editing, annotation, forms, OCR, Word/Excel conversion, AI chat, mobile apps. Target: everyday users wanting a free Acrobat replacement.

**PDF Arranger**
- Latest 1.14.0 (May 23, 2026); 1.13.0 (Feb 1, 2026) added text search — [Wikipedia](https://en.wikipedia.org/wiki/PDF_Arranger); [Adaptiva](https://adaptiva.com/patch-library/1000006206_patch_for_pdf_arranger_x64); [PortableApps](https://portableapps.com/node/82537)
- GPL-3.0; Python/GTK on pikepdf; Linux (Debian/Arch/Fedora/openSUSE, Flatpak, Snap), FreeBSD, Windows, macOS; merge/split, rotate, crop, rearrange via GUI; image import if img2pdf installed — [GitHub](https://github.com/pdfarranger/pdfarranger)
- Fully offline (local app, no service). Fam Jam coverage: M yes, S yes, O yes (visual), R yes, I2P partial (needs img2pdf); C/PW/WM/PN/SIG/P2I not mentioned on README. Target: Linux desktop users wanting a simple visual page organizer.

**Sejda PDF Desktop**
- Free tier: 3 tasks per day, docs up to 50MB and 200 pages; Pro unlimited. Desktop app upgradable to Pro. No perpetual licenses anymore; Week Pass, monthly web, Desktop+Web annual plans (Week Pass ~$5 web; desktop prices garbled on page, likely $7.95/week, unverified) — [Sejda desktop](https://www.sejda.com/desktop); [Sejda pricing](https://www.sejda.com/pricing); [Capterra](https://www.capterra.com/p/164130/Sejda-PDF/pricing/)
- Fam Jam coverage & offline: desktop app processes locally (see Gaps); broad toolset including edit, forms, OCR per TechRadar — [TechRadar](https://techradar.com/reviews/sejda). Cap of 3 tasks/day is the key limit.

**PDF-XChange Editor (Tracker/PDF-XChange Co.)**
- >70% of features usable without license; remaining (clearly identified) Pro features place a "trial"/demo watermark on output when used unlicensed (e.g. Enhanced OCR, create fillable forms, dynamic stamps); Pro features can be hidden in Preferences > Registration — [PDF-XChange KB 186](https://www.pdf-xchange.com/knowledgebase/186-How-do-I-Remove-Demo-stamps-from-my-Document-and-why-are-they-there); [KB 229](https://www.pdf-xchange.com/knowledgebase/229-How-do-I-hide-the-PRO-features-in-the-free-versions-of-PDF-XChange-products); [demo limits](https://www.tracker-software.com/product/pdf-xchange-editor/demo_limits)
- Windows only; versions reported 10.8.x–11.1.x (conflicting) — [TechRadar](https://www.techradar.com/reviews/pdf-xchange-editor); [downloads](https://pdf-xchange.com/product/downloads/pdf-xchange-editor)
- Offline local app. Target: power users (dense ribbon UI); strong annotation/markup in free mode. Page-manipulation features like insert/merge/watermark/page numbers: which are free vs watermarked could not be verified ([comparison chart](https://pdf-xchange.com/pdf-xchange-products-comparison-chart)).

**Smallpdf (desktop app)**
- Pro trial: 7 days unlimited, then auto-downgrade to free; credit card required; Pro listed ~$15/month (older reviews $9) — [Smallpdf blog](https://smallpdf.com/blog/smallpdf-free-vs-pro-plan-comparison); [Software Advice](https://www.softwareadvice.com/cms/smallpdf-profile/); [Capterra](https://capterra.com/p/172606/Smallpdf/pricing/)
- Microsoft Store listing describes offline tools (convert, edit, compress); Capterra summary says reviewers flag lack of offline access and billing issues — conflicting — [Microsoft Store](https://apps.microsoft.com/detail/9pbfk53t69zk?hl=en-US); [Capterra](https://capterra.com/p/172606/Smallpdf/)
- Compress-to-chosen-size guidance exists on Smallpdf blog — [Smallpdf](https://smallpdf.com/blog/compress-pdf-to-chosen-size). Target: everyday/business users, subscription-oriented.

**iLovePDF Desktop**
- Windows and macOS; runs locally/offline; tools include watermark (text/image), page numbers, protect (password), plus merge/split/compress etc. — [PDF Association product page](https://pdfa.org/product/ilovepdf-desktop/); [iLovePDF blog](https://www.ilovepdf.com/blog/offline-pdf-editor-ilovepdf-desktop)
- Free tier limited: Microsoft Store mentions a 10-task free trial for desktop features; mobile free tasks renew daily; Premium removes page/size caps. Official free-tier numbers conflict (an iLovePDF page claims unlimited offline processing for most tools) — [Microsoft Store](https://www.microsoft.com/ko-kr/p/ilovepdf/9p6rwbq383jm); [App Store](https://apps.apple.com/ca/app/id1207332399?l=en-ca); [iLovePDF platform guide](https://www.ilovepdf.com/pl/blog/pdf-web-or-desktop)
- Compress-to-specific-size is presented as a how-to (not a target-size control) — [iLovePDF blog](https://www.ilovepdf.com/sv/blog/compress-pdf-to-specific-size)

**Okular / Xournal++ / LibreOffice Draw / others**
- LibreOffice Draw: most recommended open-source editor for simple text/object edits on text-based PDFs; limited for heavy editing — [ONLYOFFICE blog 2026](https://onlyoffice.com/blog/2026/04/linux-pdf-editors); [Guru99](https://www.guru99.com/open-source-pdf-editors.html)
- Okular: free/open-source annotation tool; no conversion, cannot rearrange pages — [Guru99](https://www.guru99.com/open-source-pdf-editors.html)
- Xournal++, Scribus, Inkscape also listed as open-source PDF editors; ONLYOFFICE is the open-source editor with a built-in AI assistant — [Guru99](https://www.guru99.com/open-source-pdf-editors.html); [ONLYOFFICE](https://onlyoffice.com/blog/2026/04/linux-pdf-editors)
- BentoPDF (open-source, browser/client-side PDF toolkit) appears active in 2026 with issues referencing Stirling compression — [BentoPDF issue](https://github-users.yhajoa.workers.dev/alam00000/bentopdf/issues/704)

### Inferences
- Fam Jam's exact feature set (merge/split/compress/convert/organize/protect/watermark/page numbers/signature) is closely matched by PDF24 Creator (Windows only) and Stirling-PDF (cross-platform, but heavier, with server-dependent tools). Fam Jam's clearest differentiators: cross-platform (incl. Linux) + fully offline for every tool + family-friendly simplicity + no account.
- Stirling's offline desktop mode reportedly excludes compression and OCR without a server — if confirmed, Fam Jam's offline compress (with target size + grayscale) is a concrete advantage vs Stirling desktop.

### Gaps
- Could not fetch official pages for PDF24, PDFsam, PDFgear, Stirling docs (network blocked); feature lists partially from snippets.
- Not verified this round: PDF24 OCR/target-size compression; PDFgear watermark & page numbers; Sejda desktop offline status; Smallpdf desktop exact offline scope and Linux availability (believed Win/Mac only); Briss (crop tool, believed largely dormant) — no 2026 sources found.

## Q2. Which are truly free with no limits vs capped/watermarked?

### Takeaway
Truly free, unlimited: PDF24 Creator, PDFsam Basic, PDF Arranger, Stirling-PDF (open-core core features), PDFgear (free now, future paid options possible), LibreOffice Draw, Okular, Xournal++. Capped/watermarked: Sejda (3 tasks/day, 50MB/200 pages), iLovePDF desktop (task-limited free/trial), Smallpdf (7-day trial then free tier), PDF-XChange (watermark on Pro features), PDFsam Visual/Enhanced (paid).

### Cited Findings
- PDF24 free for private and commercial use — [TechRadar](https://www.techradar.com/reviews/pdf24-creator)
- PDFgear $0, no watermarks/accounts; possible future paid advanced options — [G2](https://www.g2.com/products/pdfgear/pricing); [Wikipedia](https://en.wikipedia.org/wiki/PDFgear)
- Sejda 3 tasks/day, 50MB/200 pages — [Sejda](https://www.sejda.com/desktop)
- PDF-XChange trial watermark on Pro features — [PDF-XChange KB](https://www.pdf-xchange.com/knowledgebase/186-How-do-I-Remove-Demo-stamps-from-my-Document-and-why-are-they-there)
- iLovePDF desktop 10-task free trial — [Microsoft Store](https://www.microsoft.com/ko-kr/p/ilovepdf/9p6rwbq383jm)
- Smallpdf 7-day trial, card required — [Smallpdf](https://smallpdf.com/blog/smallpdf-free-vs-pro-plan-comparison); [Capterra](https://capterra.com/p/172606/Smallpdf/pricing/)
- Stirling free tier no time limit; free server ≤5 users — [Stirling pricing](https://stirlingpdf.com/pricing)

### Inferences
- "Free with no strings" is crowded on Windows (PDF24) but thinner on macOS/Linux for a single all-in-one, simple app.

### Gaps
- PDF24 historically shows ads/promotions in its web tools; not verified for desktop in 2026.

## Q3. Which run 100% offline vs upload files?

### Takeaway
Fully local: PDF24 Creator (except fax), PDFsam, PDF Arranger, PDF-XChange, LibreOffice/Okular/Xournal++. Mostly local: PDFgear (AI is cloud), Stirling desktop (some tools need server/cloud), iLovePDF desktop (local per vendor). Unclear: Smallpdf desktop (conflicting).

### Cited Findings
- See per-product citations above: [PC-WELT on PDF24](https://www.pcwelt.de/?p=1203881); [Gizmodo on PDFgear](https://gizmodo.com/download/pdfgear); [Stirling docs](https://docs.stirlingpdf.com/Modes%20and%20Licensing); [PDF Association on iLovePDF](https://pdfa.org/product/ilovepdf-desktop/); [Microsoft Store Smallpdf](https://apps.microsoft.com/detail/9pbfk53t69zk?hl=en-US) vs [Capterra](https://capterra.com/p/172606/Smallpdf/)

### Inferences
- Freemium desktop apps (Smallpdf, iLovePDF, Sejda) require accounts/licensing checks even if processing is local — a privacy-minded family may still prefer no-account tools.

### Gaps
- No independent network-traffic audits found for any product.

## Q4. Compress-to-target-size, page numbers, watermark, password, signature image

### Takeaway
Only Stirling-PDF has a documented compress-to-target-size control among those checked; iLovePDF/Smallpdf offer how-to guidance rather than a target field. PDF24 and iLovePDF Desktop cover page numbers + watermark + password + signing; PDFsam Basic and PDF Arranger cover none of these.

### Cited Findings
- Stirling target size (`expectedOutputSize`) — [Stirling docs](https://docs.stirlingpdf.com/Functionality/Compress/)
- PDF24 page numbers, overlays/watermark, protect, sign — [TechRadar](https://www.techradar.com/reviews/pdf24-creator); [Microsoft Store](https://apps.microsoft.com/detail/xpfd51h3vqzfm0?hl=en-US)
- iLovePDF Desktop watermark, page numbers, protect — [PDF Association](https://pdfa.org/product/ilovepdf-desktop/)
- PDFgear signatures (type/draw/upload image) — [Gizmodo](https://gizmodo.com/download/pdfgear)

### Inferences
- Fam Jam's "compress to target size + grayscale" and "signature with transparent paper background" are differentiators vs most free tools (transparent-background signature cleanup not documented in any competitor found).

### Gaps
- Grayscale conversion support per competitor not verified; transparent-signature background removal not confirmed anywhere.

## Q5. User experience target

### Takeaway
Power-user tools: Stirling-PDF (self-hosting, pipelines, API), PDFsam Basic (range typing), PDF-XChange (dense UI). Everyday users: PDFgear, PDF24 (toolbox of simple tools), iLovePDF/Smallpdf (polished, upsell-driven). PDF Arranger: simple, single-purpose visual organizer.

### Cited Findings
- PDFsam Basic works by typing page ranges; Visual adds thumbnails — [PDFsam FAQ](https://pdfsam.org/faq/)
- Stirling: pipelines, REST API, SSO, enterprise — [GitHub](https://github.com/Stirling-Tools/Stirling-PDF)
- PDFgear "best for a completely free PDF editor with reliable core tools" — [The Business Dive](https://thebusinessdive.com/pdfgear-review)

### Inferences
- An explicitly "family" positioned, cross-platform, no-account, offline toolkit appears to be an open niche; nearest everyday-user equivalents are either Windows-only (PDF24) or have cloud AI/account aspects (PDFgear, iLovePDF, Smallpdf).

### Gaps
- No usability studies; UX characterizations rely on reviews.
