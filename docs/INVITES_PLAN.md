# Invites: plan

A new **Invites** tab in the left pane, for making invitations (birthdays, weddings, pujas, get-togethers) and greetings (Diwali, Christmas, birthday wishes, thank-yous) and sending them to family and friends.

## What others do, and what we take from it

| Service | What it does well | What people pay or put up with | What we take |
|---|---|---|---|
| **Greetings Island** | Pick an occasion, pick a design, edit the words. Photos, stickers and fonts. Flat and foldable cards to print. RSVP page with link or QR code | Watermark on free designs, premium library behind a subscription. Reviews mention finding a charge only when printing, and A4 cards that print with a wide white border | The occasion → design → words flow, foldable cards, QR on the card. No watermark, no locked designs, true-size printing |
| **Evite** | Free invitations with guest list and RSVP | Shows ads on the free tier | A guest list with headcounts, no ads |
| **Paperless Post** | Good-looking stationery | Paid "coins" per guest | Careful typography and colour choices for each design |
| **Partiful** | Quick, casual, made for phones | Few design choices | A ready-made message to paste in a chat |
| **Punchbowl** | Children's party themes | Membership after a trial | Children's designs |
| **Canva** | Full design freedom, and by far the most templates, found by event, theme, style and colour | Some templates need a paid plan. No built-in guest list: replies go through a form or an add-on app | Browsing by occasion, style and colour. Own colours. A photo as the whole card. A finished Canva picture can be sent and printed from here. Text is laid out automatically so a card can't end up broken |
| **Indian invite apps** (1Invites, EasyInvite and others) | Hindi, festivals, WhatsApp sharing | Replies through their website | Hindi text, Indian festivals and ceremonies, WhatsApp first |

This comes from store listings, help pages, reviews and comparison articles (some of those written by competing vendors), not from using each product. Sources are at the end.

### A closer look at Canva

Canva's site can't be opened from where this was researched, so this comes from its pages as a search engine has indexed them, not from using it. The template counts it shows differ from page to page, so treat them as rough.

| What Canva's pages show | In this app |
|---|---|
| Pages by event: [party invitations](https://www.canva.com/invitations/templates/party/) for cocktails, Thanksgiving, baby showers, graduations, housewarmings, bridal showers, open houses and more | 121 occasions in 9 groups, each with ready wording |
| [Children's birthdays](https://www.canva.com/invitations/templates/kids-birthday/), about 1,500 templates: dinosaurs, superheroes, jungle, farm, construction, football; also [princess](https://www.canva.com/invitations/templates/princess-birthday/), unicorn and mermaid | 25 children's designs, each in several colours, covering all of those |
| Wedding styles: [boho](https://www.canva.com/wedding-invitations/templates/boho/), [rustic](https://www.canva.com/wedding-invitations/templates/rustic/), [beach](https://www.canva.com/wedding-invitations/templates/beach/), [modern](https://www.canva.com/wedding-invitations/templates/modern/) | All four, plus royal arch, elephants, peacocks, monogram, marble, geometric and others |
| Pages by look: [floral](https://www.canva.com/invitations/templates/floral/), [vintage](https://www.canva.com/invitations/templates/vintage/), [purple](https://www.canva.com/invitations/templates/purple/) | 10 styles and 9 colours, which can be combined |
| Indian occasions: [puja](https://www.canva.com/create/puja-invitations/), [griha pravesh in Hindi](https://www.canva.com/hi_in/banaye/cards/griha-pravesh-invitation/), [Diwali](https://www.canva.com/ecards/templates/diwali/). The search results showed no page of its own for Indian weddings | Haldi, mehndi, sangeet, mundan, annaprashan, upanayanam and over 20 Indian festivals, many with Hindi wording |
| Replies through a form or an app such as [Easy RSVP](https://www.canva.com/st_za/apps/AAGN0i9muPI/easy-rsvp) | Guest list and head count built in, replies on WhatsApp |

**Where Canva is still ahead:** thousands of templates against 119, a stock photo and drawing library, free placement of every piece of text, animation, and several people editing one design. For a card that needs those, make it there and bring the picture in with *Use my own picture*.

## What makes ours different

- **Private:** guest names, numbers and photos stay on this computer. There is no account and nothing is uploaded.
- **Free of watermarks and locked designs.**
- **Connected to the rest of the app:** it suggests cards from birthdays and holidays in the family calendar, and puts your event on that calendar.

## The one real trade-off: RSVPs

Live RSVP tracking needs a website that guests can reach. This app has no server, so instead:

- The card carries a **QR code** and the message a **link** that open a WhatsApp chat with the host, with the start of the reply already typed.
- The host marks each reply in the guest list. The app keeps the headcount and shows who hasn't answered.

An online RSVP page could be added later, but it would need hosting and would store guests' details online. That is a decision for you, so it is not part of this version.

## What is in this version

1. **Gallery.** Two halves, Invitations and Wishes. 121 occasions in groups and 119 designs, with search and filters for style and colour. Choose an occasion and see designs already filled with fitting words, the best ones first and then all the others. Or start from your own picture.
2. **Coming up.** Birthdays, anniversaries and festivals in the next weeks from the family calendar, each one click from a card.
3. **Editor** with a live preview:
   - *Design:* change design, colours, lettering and shape (5×7 card, square, phone story) without losing words. Choose your own paper, word and drawing colours, or shift all of them together. Words are kept readable whatever is chosen.
   - *Words:* several ready wordings for each occasion, in English and, for common ones, Hindi. Everything is editable.
   - *Photo and stickers:* your photo in a frame, across the top or as the whole card (iPhone photos work), a finished picture used as it is, stickers you drag into place.
   - Text always fits: it is resized and balanced to the space the design leaves free.
4. **Checks before sending:** missing name, date in the past, RSVP date after the event, end before start, text too small to read.
5. **Guests:** type, paste or drop a contacts file (.vcf, .csv). Status, party size, headcount, reminder list, export to a spreadsheet. Copy guests from an earlier invite.
6. **Send:**
   - Save as PNG or JPG, copy the picture, copy the message.
   - WhatsApp or e-mail to each guest with their name in the message. (WhatsApp does not let an app attach the picture for you, so it is pasted in.)
   - A calendar file guests can add to their phone.
   - Print: single card, several per sheet with cut marks, or a folded card, on A4 or Letter.
7. **Family calendar:** add the event with reminders, and update it when the invite changes.

## How it is built

| Piece | Where |
|---|---|
| Card, guests, checks (no screen code, unit tested) | `src/lib/invites/{model,occasions,occasionsMore,guests,share}.ts` |
| Fitting text to the card (unit tested) | `src/lib/invites/layout.ts` |
| Drawings and designs, all drawn in code: no stock art to license | `src/lib/invites/{art,art2,designs,designsKids,designsParty,designsStyle,designsFestival}.ts` |
| Styles, search and colours | `src/lib/invites/{catalog,palette}.ts` |
| Drawing a card, and files to save or print | `src/lib/invites/{render,output}.ts` |
| Screens | `src/views/Invites.tsx`, `src/views/invites/*` |
| Saving (`src/lib/invites/store.ts`) | `invites.json` in the app's data folder, with a backup of the previous save, like bills and resumes |

Fonts are open-licence (OFL) and bundled, so cards look the same on every computer and work offline.

## Later, if wanted

Online RSVP page, animated cards and videos, printed envelopes and address labels, more languages, multi-event wedding invitations.

## Sources

[Greetings Island: watermark](https://help.greetingsisland.com/hc/en-us/articles/360015154074-Invitations-watermark-removal) · [flat cards](https://help.greetingsisland.com/hc/en-us/articles/13152106258449-How-to-customize-a-flat-card) · [folded cards](https://help.greetingsisland.com/hc/en-us/articles/13151866677137-How-to-customize-a-folded-card) · [reviews](https://www.trustpilot.com/review/greetingsisland.com?page=6) · [Greenvelope's comparison](https://www.greenvelope.com/resources/best-evite-alternatives) · [RSVPify's comparison](https://rsvpify.com/top-paperless-post-alternatives/) · [1Invites](https://apps.apple.com/in/app/id1320828574) · [EasyInvite](https://easyinvite.in/hindi/vratabandha)
