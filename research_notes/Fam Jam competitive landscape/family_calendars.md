# Family calendar apps and devices: competitors to Fam Jam Utility Bam's calendar (as of Dec 2026)

Method note: this session could not open web pages. Fetches to cozi.com, support.google.com and usecarly.com were refused by the network allowlist, so every finding below comes from search-result snippets of the cited pages. Treat prices as "reported", and check the vendor page before publishing. Anything that comes from general knowledge and was NOT checked in this session is labelled "(unverified)" and kept under Inferences or Gaps.

Reference point (Fam Jam calendar): free, offline, local-only desktop app (Windows/macOS/Linux). It has month, day and agenda views, per-member colours and a member filter, repeats with an end date, location and notes. Its .ics import merges by UID (updates instead of duplicating, keeps newer local edits, deleted events stay deleted, undo last import). Its .ics export updates an existing file in place. It has no sync, mobile app, reminders, sharing or URL subscriptions.

## Q1. Fact sheets per product (price, platforms, sync/privacy, family features, .ics, reminders, offline, what Fam Jam lacks)

### Takeaway
Almost every family calendar is a cloud service built around sync across phones. The free tiers come from big platforms (Google, Apple, Microsoft) or are ad-supported (Cozi, TimeTree). Premium tiers cost about $39–$90 a year. Wall displays cost about $300–$700 plus a $79–$86 yearly subscription. AI event extraction from emails and photos is now a premium upsell everywhere (Cozi Max, Skylight Plus "Magic Import", Ohai, Milo). Only desktop clients (Thunderbird, GNOME/Evolution, Apple Calendar "On My Mac") work fully locally, and none of them is family-oriented.

### Cited Findings

**Google Calendar plus the Google family group**
- Creating a Google family group automatically creates a family calendar that all members can add events to. The family manager owns it by default and can transfer ownership. — [Google Help: Use a family calendar on Google](https://support.google.com/families/answer/7157782?hl=en)
- Family Link (parental controls) is separate from the family calendar. A 2024 community thread reports a supervised teen account that could not see the family calendar. — [Google Calendar community thread, Jun 2024](https://support.google.com/calendar/thread/282331790/supervised-family-member-cannot-view-family-calendar-tried-all-workarounds?hl=en)
- Older coverage says the family calendar is deleted if the family manager leaves, and non-family members can be invited to events but not to the calendar itself (possibly outdated). — [How-To Geek / older coverage summarised in search](https://www.howtogeek.com/264116/how-to-share-a-google-calendar-with-other-people/)
- On import, guests and conference data are not imported. The "Processed zero events" error can appear "if you clicked the Import button more than once". — [Google Help: Fix problems importing](https://support.google.com/calendar/answer/45654?hl=en); [Google Help: Import events](https://support.google.com/calendar/answer/45664?hl=en)

**Apple Calendar plus Family Sharing**
- Setting up Family Sharing automatically creates a shared calendar called "Family" on every member's devices. — [Apple iPhone User Guide: Share iCloud calendars](https://support.apple.com/guide/iphone/share-icloud-calendars-iph7613c4fb/12.0/ios)
- The Family calendar cannot be deleted, only hidden, and stopping Family Sharing removes it. Some users report it never appeared or vanished from one device (anecdotal). — [Apple Community](https://discussions.apple.com/thread/6662465); [Apple Community](https://discussions.apple.com/thread/254381258)
- Mac Calendar imports .ics via File > Import. Apple warns that importing a calendar *archive* replaces all current calendar data. — [Apple: Import or export calendars on Mac](https://support.apple.com/bn-in/guide/calendar/icl1023/27.0/mac/27)

**Microsoft Outlook.com plus Microsoft Family**
- Outlook.com's old family calendar was retired. It was replaced by a group-based calendar under Groups in Outlook.com and Outlook mobile, and is no longer supported in Windows Mail, Outlook desktop or some third-party apps. — [Microsoft Support: Use shared family calendars in Outlook.com](https://support.microsoft.com/office/use-shared-family-calendars-in-outlook-com-7d21512a-eac5-4597-816b-6bf5ff8554ed); [Windows Latest, Sep 2020](https://windowslatest.com/2020/09/14/microsoft-outlook-shared-family-calendar-missing/amp)
- The "Your Family" calendar is tied to the Microsoft Family group, so removing members made it vanish. In a June 2026 thread, a shared family calendar disappeared for one user, and a support agent reportedly called it a system-wide issue. — [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/716168/your-family-calendar-outlook-com); [Microsoft Tech Community, 2026](https://techcommunity.microsoft.com/discussions/outlookgeneral/outlook-com-shared-calendar-disappeared-for-one-user/4528533)
- Microsoft has a support article on deleting duplicate calendar items. It says the "Do not import duplicates / Replace duplicates" options belong to the Import/Export Wizard, which is the PST/CSV path and not .ics. — [Microsoft Support: Delete duplicate calendar items](https://support.microsoft.com/en-gb/office/delete-duplicate-calendar-items-315db055-0bc6-4525-bb50-66ef87871b10)
- A Microsoft Q&A thread asks how to undo an .ics import into new Outlook. The answer: imported events are merged into the existing calendar and must be removed by hand or via a filtered view, so there is no undo. — [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/5819455/how-so-i-undo-ics-imported-to-new-outlook-calendar)

**Cozi Family Organizer**
- Free tier has ads. Cozi Gold is $39/yr: removes ads, up to 3 reminders per event, covers the whole account, priority support, and a 2-week trial when bought on the web. — [Cozi compare plans](https://www.cozi.com/compare-plans/)
- Cozi Max is $79/yr: Gold plus AI Event Import (turns emailed invitations into calendar events), AI Recipe Creator and AI Meal Planner. AI features are mobile-app only. — [Cozi Max](https://www.cozi.com/cozi-max/); [Mailfence roundup](https://blog.mailfence.com/best-family-calendar-app/)
- Calendar feeds to and from Google, Outlook and Apple are one-way, with no two-way editing. Some blogs list $40 / $79.99, and regional prices differ (AU/UK App Store). — [itechguides Cozi review](https://www.itechguides.com/products/cozi/); [App Store AU](https://apps.apple.com/au/app/id407108860)

**TimeTree**
- Free with ads. Premium is about $4.49/month or $44.99/year with a 30-day trial. It adds ad removal, file attachments and a vertical calendar view. There is no group plan, so each person who wants it ad-free subscribes individually. — [Klubraum TimeTree review 2026](https://klubraum.com/blog/timetree-alternative-for-clubs/); [TimeTree Help: How much does TimeTree cost](https://support.timetreeapp.com/hc/en-us/articles/360000290802-How-much-does-TimeTree-cost); [TimeTree Newsroom 2022](https://timetreeapp.com/intl/en/newsroom/2022-04-19/timetree-premium)

**FamCal (Beesoft Apps)**
- iOS in-app purchases include "FamCal Gold Subscription" at $3.99, plus $26.99 and $39.99 items. Which one is the main premium plan is unclear. — [App Pricing Lab: FamCal](https://apppricinglab.com/app/apple/1098999871)
- Roundups describe it as a strong free shareable family calendar for mixed iPhone/Android households. — [Mailfence roundup](https://blog.mailfence.com/best-family-calendar-app/)

**FamilyWall**
- Premium covers the whole family. Tracker prices: $7.99/month and $44.99/year. An older App Store snapshot shows $41.99/yr and $4.99. — [FamilyWall: What is included in Premium](https://support.familywall.com/en/support/solutions/articles/47001239196-what-is-included-in-familywall-premium-); [App Pricing Lab: FamilyWall](https://www.apppricinglab.com/iap/apple/496889629)

**Maple (family assistant)**
- Wander acqui-hired Maple's team. Founder Michael Perry became Wander's VP of Product, and the future of the Maple app was not disclosed. — [ShortTermRentalz](https://shorttermrentalz.com/news/wander-acquires-maple/); [Wander announcement](https://www.wander.com/article/wander-welcomes-the-team-behind-maple)
- A Maple closure on Dec 31, 2026 is claimed only by competitor marketing (Nori / Carly blogs). No independent confirmation was found. — [Nori: Maple vs Nori](https://www.heynori.com/explore/compare/maple-vs-nori)

**Hearth Display (wall display)**
- Hardware lists at $699, seen on sale at $629.10 in Dec 2026, with financing available. — [Hearth Display product page](https://www.hearthdisplay.com/products/hearth-display); [wetried.it Skylight vs Hearth 2026](https://wetried.it/?p=41742)
- Family Membership: 2-year plan $155.52 ($6.48/mo), 3-year plan $207.36 ($5.76/mo). A third party cites $86.40/yr annual. The product page says membership is "required to set up your Hearth Display", but older Hearth pages say basic calendar viewing and sync work without it. These two statements conflict. — [Hearth Family Membership](https://hearthdisplay.com/products/family-membership); [Hearth Help: What's included](https://hearth.zendesk.com/hc/en-us/articles/34947668035859-What-s-included-in-the-Hearth-Family-Membership); [Mango Display comparison](https://mangodisplay.com/mango-display-vs-hearth-display/)
- Routines, lists, meal planning and the AI helper sit behind membership. — [Mango Display: Hearth alternatives 2026](https://mangodisplay.com/best-hearth-display-alternatives/)

**Skylight Calendar (wall display plus Skylight Plus)**
- Skylight Plus is $79/yr per Skylight's help center. Older reviews cite $39. — [Skylight Help: What does a Skylight Calendar cost?](https://skylight.zendesk.com/hc/en-us/articles/35984779668379-What-does-a-Skylight-Calendar-cost); [Digital Trends](https://digitaltrends.com/home/is-skylight-plus-membership-required-skylight-cal-max)
- Calendar Max (27"): $599.99 at Walmart, a $499.99 Black Friday price on Skylight's site (+ $79/yr), and a $699 Sam's Club bundle that includes 6 months of Plus. Another source lists Cal Max "from $569.99". — [Walmart](https://www.walmart.com/ip/16401024028); [Skylight Cal Max](https://www.myskylight.com/products/skylight-calendar-max); [Sam's Club](https://www.samsclub.com/ip/Skylight-27-Calendar-Max-Charcoal-Shadowbox-WiFi-Digital-Calendar-Bundle/17383851778)
- Without Plus you can still manage local events, sync online calendars, track recurring chores and make lists. Plus adds meal planner, rewards, photo screensaver, Magic Import (events from emails and photos) and the "Sidekick" AI assistant. — [Skylight Help: Does Skylight require a subscription?](https://skylight.zendesk.com/hc/en-us/articles/36009559376795-Does-Skylight-Calendar-require-a-subscription); [Greenlight Skylight review](https://greenlight.com/learning-center/reviews/skylight-calendar-review)
- Cozyla wall display starts at $299 (15.6") with no subscription required for basic use. — [Mango Display: Hearth alternatives](https://mangodisplay.com/best-hearth-display-alternatives/)

**Fantastical (Flexibits Premium)**
- Flexibits Premium for Families covers up to 5 members. List price is about $10.49/mo or $89.99/yr (≈$7.50/mo annual). Launch prices in 2020 were $7.99/mo / $64.99/yr. — [Morgen: Fantastical pricing 2026](https://morgen.so/blog-posts/fantastical-pricing); [Flexibits blog](https://flexibits.com/blog/?p=1296); [MacRumors 2020](https://www.macrumors.com/2020/08/11/fantastical-premium-families/)
- Fantastical expanded to Windows in Oct 2024. — [MacRumors](https://www.macrumors.com/2024/10/29/fantastical-windows)

**Mozilla Thunderbird calendar**
- Re-importing the same .ics into a calendar that already holds those UIDs does not update anything. Thunderbird reports items "ignored since they exist in both destination calendar and the file", e.g. "788 items were ignored". Mozilla's workaround is to import into a new empty local calendar. — [Mozilla Support Q 1278305](https://support.mozilla.org/en-US/questions/1278305); [Mozilla Support Q 1272194](https://support.mozilla.org/de/questions/1272194)
- A long-standing bug: "Import of duplicate items from an .ics file fails to take LAST-MODIFIED into account", so a changed event is skipped rather than updated. A Mozilla Connect thread is titled "Import of a changed appointment fails". — [Bugzilla 325449](https://bugzilla.mozilla.org/show_bug.cgi?id=325449); [Mozilla Connect](https://connect.mozilla.org/t5/discussions/import-of-a-changed-appointment-fails/td-p/55420)
- Separate bug: duplicates appear with "Offline support" switched on for network calendars. — [Bugzilla 1790959](https://bugzilla.mozilla.org/show_bug.cgi?id=1790959)

**KDE / Evolution-type desktop clients (proxy for Linux PIM)**
- KDE bug: importing an event from an ics file twice adds it twice to backend storage with the same UID. Another KDE bug says "ics merging fails". — [KDE Bug 374629](https://bugs.kde.org/show_bug.cgi?id=374629); [KDE Bug 378391](https://bugs.kde.org/show_bug.cgi?id=378391)

**AI family assistants (2025–2026)**
- Ohai.ai (founded by Care.com's founder): reported premium from $9.99/mo, and another source says "under $30/mo". It started as text-message and web based and now also has a Google Play app. One App Store reviewer complained there was no calendar view. — [Fortune 2024](https://fortune.com/2024/02/02/ohai-ai-care-personal-assistant-organizer/); [Ohai App Store](https://apps.apple.com/us/app/id6477802468); [Ohai on Google Play](https://play.google.com/store/apps/developer?id=Ohai.ai); [Wikipedia: Ohai.ai](https://en.wikipedia.org/wiki/Ohai.ai)
- Milo (joinmilo.com): SMS-based AI "co-pilot for parents". Reported at $10–$15/mo with no free plan (sources dated Sep 2025). — [Proddducts](https://proddducts.beehiiv.com/p/wwwjoinmilocom); [G2 Milo pricing](https://www.g2.com/products/milo-assistant/pricing)
- Ollie is a text-message family assistant with no app. Nori and Carly are other 2026 entrants; their blogs rank competitors and are biased. — [Mailfence roundup](https://blog.mailfence.com/best-family-calendar-app/); [Nori vs Cozi](https://heynori.com/article/comparisons/nori-vs-cozi)

### Inferences
- Fam Jam lacks, versus nearly all of these: sync across family phones (the defining feature of Google/Apple/Outlook family calendars, Cozi, TimeTree, FamCal, FamilyWall and the wall displays), mobile apps, reminders and notifications (Cozi Gold sells "3 reminders per event" as a premium perk), subscriptions to URL feeds (school, sports, holidays), AI extraction from emails and photos, wall-display or kiosk form factors, and chores, rewards and meal planning tied into the calendar (Skylight, Hearth, Cozi Max). Fam Jam may have some list/chore features elsewhere in the app; that is outside this calendar scope.
- Fam Jam's possible advantages: no account, no ads, no subscription, works offline, Linux support (only Thunderbird, GNOME/Evolution and web apps cover Linux), and the most careful .ics round-trip found in this research (see Q2).
- (Unverified, general knowledge) Google, Apple and Microsoft calendars carry no in-app ads, but they require a cloud account. GNOME Calendar is a front end to Evolution Data Server and supports local calendars and .ics import. Apple Calendar can keep "On My Mac" local calendars when iCloud is off.

### Gaps
- Official 2026 pricing pages for Cozi, TimeTree, FamCal, FamilyWall, Fantastical, Ohai and Milo could not be opened. All figures are from search snippets or third-party trackers.
- Whether Maple actually shuts down on Dec 31, 2026 is not confirmed.
- No sourced detail was found on GNOME Calendar/Evolution .ics re-import behaviour, Microsoft Family Safety calendar features in 2026, or which apps offer full offline editing.
- Not checked: FamilyWall and FamCal feature lists (chores, meals, location sharing) and whether they support .ics export.

## Q2. Which family calendars work without an account or cloud (fully local)?

### Takeaway
None of the dedicated family calendar apps or devices found works without a cloud account. Cozi, TimeTree, FamCal, FamilyWall, Skylight, Hearth, Ohai and Milo are all built on account-based cloud sync, and Hearth even reportedly requires a membership to set up. Fully local options are general-purpose desktop clients (Thunderbird local calendars, GNOME/Evolution, KDE, Apple "On My Mac"), and none of them has family-member concepts. That leaves "free + local + family-oriented" largely uncontested by the products surveyed.

### Cited Findings
- Thunderbird supports local calendars, which Mozilla support recommends as an import target. — [Mozilla Support Q 1278305](https://support.mozilla.org/en-US/questions/1278305)
- Google's family calendar requires a Google family group. Apple's requires Family Sharing (iCloud). Microsoft's lives in Outlook.com Groups. — [Google Help](https://support.google.com/families/answer/7157782?hl=en); [Apple Guide](https://support.apple.com/guide/iphone/share-icloud-calendars-iph7613c4fb/12.0/ios); [Microsoft Support](https://support.microsoft.com/office/use-shared-family-calendars-in-outlook-com-7d21512a-eac5-4597-816b-6bf5ff8554ed)
- Hearth: "Membership is required to set up your Hearth Display" (this conflicts with older pages). — [Hearth Family Membership](https://hearthdisplay.com/products/family-membership)
- Cloud family calendars can lose data at the provider. Examples: Microsoft retired its old family calendar, a 2026 thread reports a family calendar disappearing, and a Thurrott forum thread is titled "Microsoft stole all our Family Calendars!". — [Windows Latest](https://windowslatest.com/2020/09/14/microsoft-outlook-shared-family-calendar-missing/amp); [MS Tech Community 2026](https://techcommunity.microsoft.com/discussions/outlookgeneral/outlook-com-shared-calendar-disappeared-for-one-user/4528533); [Thurrott forum](https://www.thurrott.com/forums/microsoft/office/thread/microsoft-stole-all-our-family-calendars-class-action-suit-in-the-making)

### Inferences
- Privacy- and longevity-minded families (who have seen Microsoft's retirement, Maple's acqui-hire and subscription creep) are a plausible niche for Fam Jam. The cost of that niche is no phone access.

### Gaps
- The privacy policies and data-use terms of Cozi, TimeTree and others (for example ad targeting) were not retrieved.

## Q3. How do major calendars handle re-importing the same .ics (duplicates vs update by UID)?

### Takeaway
Documented and user-reported behaviour shows that mainstream calendars do NOT reliably merge re-imported .ics files by UID.
- Thunderbird skips existing UIDs and does not apply updates.
- Apple Calendar creates duplicate copies, and one report shows it assigning a second UID.
- KDE stores duplicates with the same UID.
- Outlook has no undo for an .ics import; its duplicate options apply only to PST/CSV.
- Google documents no UID-merge behaviour; its help only hints that clicking Import twice yields "Processed zero events".

Fam Jam's merge-by-UID with newer-edit wins, tombstones for deleted events and undo is a real differentiator, though a niche one.

### Cited Findings
- Thunderbird: existing UIDs are "ignored", and LAST-MODIFIED is not considered, so updated events are not applied. — [Mozilla Support Q 1278305](https://support.mozilla.org/en-US/questions/1278305); [Bugzilla 325449](https://bugzilla.mozilla.org/show_bug.cgi?id=325449)
- Apple Calendar: a developer found that an event imported with a preset UID got a second UID on export, and re-importing with the same UID and a higher SEQUENCE did not update the event (macOS Ventura). — [Apple Developer Forums thread 734647](https://developer.apple.com/forums/thread/734647)
- Apple Calendar: importing the same file twice produces real duplicates, and Mac Calendar has no duplicate finder (third-party guide). — [flaviocopes: remove duplicate events in Calendar on Mac](https://flaviocopes.com/apps/tutorials/remove-duplicate-events-calendar-mac/)
- Google Calendar: "Processed zero events" may appear if you clicked Import more than once. There is no documented UID-merge or update semantics, and no undo is documented. — [Google Help: Fix problems importing](https://support.google.com/calendar/answer/45654?hl=en)
- Outlook: a third-party blog claims Outlook "matches on UID and updates in place… respecting SEQUENCE", but that a source randomising UIDs yields a full duplicate set (unverified by Microsoft). Microsoft Q&A says imported events merge into the calendar with no undo. — [AddCal blog](https://addcal.co/blog/how-to-add-an-ics-file-to-outlook); [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/5819455/how-so-i-undo-ics-imported-to-new-outlook-calendar)
- KDE: importing the same ics twice adds it twice with the same UID. — [KDE Bug 374629](https://bugs.kde.org/show_bug.cgi?id=374629)
- Many duplicate complaints trace to sources that change UIDs between exports, for example Office 365 feeds giving a different UID each time. In that case UID-based de-duplication cannot help. — [The Events Calendar forum](https://theeventscalendar.com/support/forums/topic/office-365-duplicate-events-followup/)
- Feeds that reuse one UID across years cause events to collapse (Thunderbird 2024 bug). — [Bugzilla 1922772](https://bugzilla.mozilla.org/show_bug.cgi?id=1922772)

### Inferences
- Fam Jam should guard against two edge cases: unstable UIDs from the source (fall back to matching on summary + start time?) and UIDs reused across distinct events (check RECURRENCE-ID and DTSTART). Both are documented causes of failure in other apps.
- Most mainstream users avoid re-importing by *subscribing* to URLs instead, which Fam Jam does not support. This is a gap for school and sports schedules.

### Gaps
- No official Google statement on whether re-import with the same UID updates, skips or duplicates. A hands-on test is needed.
- Official Microsoft documentation for .ics UID handling in new Outlook / Outlook.com was not found.

## Q4. Table-stakes features and pricing summary

### Takeaway
Table stakes in 2026:
- shared real-time sync across iOS and Android phones
- per-member colours
- recurring events
- reminders/notifications (Cozi treats more of them as paid)
- import of external calendars (Google, Apple, Outlook)
- lists

Differentiators that are now common in paid tiers: AI event extraction from emails and photos, meal planning, chores with rewards, and photo frames on wall displays.

### Cited Findings
- Price grid (reported):
  - Cozi: free with ads; Gold $39/yr; Max $79/yr — [Cozi](https://www.cozi.com/compare-plans/)
  - TimeTree Premium: $44.99/yr — [Klubraum](https://klubraum.com/blog/timetree-alternative-for-clubs/)
  - FamilyWall Premium: about $44.99/yr — [App Pricing Lab](https://www.apppricinglab.com/iap/apple/496889629)
  - Fantastical Family: $89.99/yr — [Morgen](https://morgen.so/blog-posts/fantastical-pricing)
  - Skylight Plus: $79/yr plus hardware of about $500–$700 for Cal Max — [Skylight Help](https://skylight.zendesk.com/hc/en-us/articles/35984779668379-What-does-a-Skylight-Calendar-cost)
  - Hearth: $699 hardware plus a $5.76–$7.20/mo membership — [Hearth](https://hearthdisplay.com/products/family-membership)
  - Ohai: about $9.99/mo; Milo: about $10–$15/mo — [CB Insights compare](https://www.cbinsights.com/compare/milo-4-vs-proof-of-learn)
  - Google, Apple and Microsoft family calendars: free with an account — see Q1 sources
- AI import from emails and pictures is a headline Skylight Plus feature, and AI Event Import is the Cozi Max headline. — [Skylight Cal Max](https://myskylight.com/products/skylight-calendar-max-classic-black-with-plus-plan/); [Cozi Max](https://www.cozi.com/cozi-max/)
- Reminders per event are a monetised feature in Cozi (up to 3 with Gold). — [Cozi compare plans](https://www.cozi.com/compare-plans/)

### Inferences
- Lacking phone sync and reminders puts Fam Jam outside the table stakes for "family calendar" as reviewers define it. Fam Jam is better positioned as a "household hub / private planner on the family PC" than head-to-head with Cozi or Skylight. Adding local desktop notifications and read-only .ics URL subscription would close the two cheapest gaps without breaking the offline/privacy stance (a URL fetch is opt-in network use).

### Gaps
- No Wirecutter, The Verge or Tom's Guide 2025–2026 reviews were retrieved (fetching was blocked), and the roundups found are mostly by competing vendors (Carly, Nori, Mango, ClickUp), so they are biased.
