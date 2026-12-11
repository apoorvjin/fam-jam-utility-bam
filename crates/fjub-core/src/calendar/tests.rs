use super::time::{When, Zone};
use super::*;

fn kolkata() -> Zone {
    Zone::named(chrono_tz::Asia::Kolkata)
}

fn ev(uid: &str, title: &str, start: &str) -> Event {
    Event { uid: uid.into(), title: title.into(), all_day: start.len() == 10, start: start.into(), ..Default::default() }
}

const GOOGLE: &str = "BEGIN:VCALENDAR\r\nPRODID:-//Google Inc//Google Calendar 70.9054//EN\r\nVERSION:2.0\r\nX-WR-CALNAME:School\r\n\
BEGIN:VTIMEZONE\r\nTZID:Asia/Kolkata\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0530\r\nTZOFFSETTO:+0530\r\nTZNAME:IST\r\nDTSTART:19700101T000000\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n\
BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20270102\r\nDTSTAMP:20261201T000000Z\r\nUID:winter-break@school\r\nSUMMARY:Winter break\r\nLAST-MODIFIED:20261101T100000Z\r\nEND:VEVENT\r\n\
BEGIN:VEVENT\r\nDTSTART;TZID=Asia/Kolkata:20261210T090000\r\nDTEND;TZID=Asia/Kolkata:20261210T103000\r\nUID:ptm@school\r\nSUMMARY:Parent\\, teacher meeting\r\nLOCATION:Room 4\\; Block B\r\n\
DESCRIPTION:Bring the\\nreport card\r\nLAST-MODIFIED:20261101T100000Z\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT30M\r\nEND:VALARM\r\nATTENDEE;CN=\"Ms. Rao: Class 5\";ROLE=CHAIR:mailto:rao@example.org\r\nEND:VEVENT\r\n\
BEGIN:VEVENT\r\nDTSTART:20261215T043000Z\r\nDURATION:PT45M\r\nUID:swim@club\r\nSUMMARY:Swimming lesson that has a very long title to make sure that folding works with ünïcödé\r\nRRULE:FREQ=WEEKLY;BYDAY=TU\r\nEXDATE:20261222T043000Z\r\nLAST-MODIFIED:20261101T100000Z\r\nEND:VEVENT\r\n\
END:VCALENDAR\r\n";

#[test]
fn reads_google_style_files() {
    let doc = ics::parse(GOOGLE, &kolkata()).unwrap();
    let events: Vec<&Event> = doc.events().collect();
    assert_eq!(events.len(), 3);

    let brk = events[0];
    assert!(brk.all_day);
    assert_eq!((brk.start.as_str(), brk.end.as_deref()), ("2026-12-24", Some("2027-01-01")), "exclusive end → last day");

    let ptm = events[1];
    assert_eq!(ptm.title, "Parent, teacher meeting");
    assert_eq!(ptm.location, "Room 4; Block B");
    assert_eq!(ptm.notes, "Bring the\nreport card");
    assert_eq!((ptm.start.as_str(), ptm.end.as_deref()), ("2026-12-10T09:00", Some("2026-12-10T10:30")));
    assert_eq!(ptm.alarms, vec![30], "a 30-minute pop-up alarm becomes a reminder");
    assert!(!ptm.extra.iter().any(|l| l.contains("VALARM")), "…and is not also kept as raw text");
    assert!(ptm.extra.iter().any(|l| l.starts_with("ATTENDEE;CN=\"Ms. Rao: Class 5\"")));
    assert!(ptm.modified > 0);

    let swim = events[2];
    assert_eq!(swim.start, "2026-12-15T10:00", "04:30 UTC is 10:00 in India");
    assert_eq!(swim.end.as_deref(), Some("2026-12-15T10:45"), "DURATION becomes an end time");
    assert_eq!(swim.repeat.as_deref(), Some("FREQ=WEEKLY;BYDAY=TU"));
    assert_eq!(swim.skip, vec!["2026-12-22T10:00"]);
    assert!(swim.title.ends_with("ünïcödé"));
}

#[test]
fn not_a_calendar_is_a_friendly_error() {
    let err = ics::parse("hello there", &kolkata()).unwrap_err();
    assert!(err.to_string().contains("not a calendar file"));
}

#[test]
fn time_zones_and_odd_inputs() {
    let z = kolkata();
    let none = Default::default();
    // New York 9:00 in winter = 19:30 India.
    assert_eq!(time::read_ics_time("20261210T090000", false, Some("America/New_York"), &z, &none), Some(When::parse("2026-12-10T19:30").unwrap()));
    // Outlook names and Mozilla-prefixed ids.
    assert_eq!(time::read_ics_time("20261210T090000", false, Some("Eastern Standard Time"), &z, &none).unwrap().text(), "2026-12-10T19:30");
    assert_eq!(time::read_ics_time("20261210T090000", false, Some("/mozilla.org/20050126_1/America/New_York"), &z, &none).unwrap().text(), "2026-12-10T19:30");
    // Unknown zone name: use the file's own offset.
    let mut fb = std::collections::HashMap::new();
    fb.insert("Custom".to_string(), -5 * 3600);
    assert_eq!(time::read_ics_time("20261210T090000", false, Some("Custom"), &z, &fb).unwrap().text(), "2026-12-10T19:30");
    // Floating times stay as written.
    assert_eq!(time::read_ics_time("20261210T090000", false, None, &z, &none).unwrap().text(), "2026-12-10T09:00");
    assert_eq!(time::parse_duration("P1DT2H").unwrap().num_minutes(), 26 * 60);
    assert_eq!(time::parse_duration("-PT15M").unwrap().num_minutes(), -15);
    assert_eq!(time::parse_offset("-0330"), Some(-12600));
}

#[test]
fn missing_uid_gets_a_stable_id_so_reimport_does_not_duplicate() {
    let file = "BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Grandma's birthday\nDTSTART;VALUE=DATE:19500314\nRRULE:FREQ=YEARLY\nEND:VEVENT\nEND:VCALENDAR\n";
    let mut cal = Calendar::default();
    let r1 = import(&mut cal, file, Some("Mom"), &kolkata(), 1000).unwrap();
    let r2 = import(&mut cal, file, Some("Mom"), &kolkata(), 2000).unwrap();
    assert_eq!((r1.added, r2.added, r2.unchanged), (1, 0, 1));
    assert_eq!(cal.events.len(), 1);
    assert_eq!(cal.events[0].member.as_deref(), Some("Mom"));
}

#[test]
fn importing_again_updates_instead_of_duplicating() {
    let mut cal = Calendar::default();
    let z = kolkata();
    let r = import(&mut cal, GOOGLE, Some("Aarav"), &z, 1_000).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged, r.in_file), (3, 0, 0, 3));
    assert_eq!(r.calendar_name.as_deref(), Some("School"));

    let again = import(&mut cal, GOOGLE, Some("Aarav"), &z, 2_000).unwrap();
    assert_eq!((again.added, again.updated, again.unchanged), (0, 0, 3));
    assert_eq!(cal.events.len(), 3);

    // The school moves the meeting (newer LAST-MODIFIED) and adds an event.
    let changed = GOOGLE
        .replace("20261210T090000", "20261211T090000")
        .replace("20261210T103000", "20261211T103000")
        .replacen("UID:ptm@school\r\nSUMMARY", "UID:ptm@school\r\nLAST-MODIFIED:20261205T100000Z\r\nSUMMARY", 1)
        .replace("END:VCALENDAR", "BEGIN:VEVENT\r\nUID:sports@school\r\nDTSTART;VALUE=DATE:20270115\r\nSUMMARY:Sports day\r\nEND:VEVENT\r\nEND:VCALENDAR");
    let r = import(&mut cal, &changed, Some("Aarav"), &z, 3_000).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged), (1, 1, 2));
    let ptm = cal.events.iter().find(|e| e.uid == "ptm@school").unwrap();
    assert_eq!(ptm.start, "2026-12-11T09:00");
    assert_eq!(cal.events.len(), 4);
}

#[test]
fn your_newer_edits_and_member_choices_survive_an_import() {
    let mut cal = Calendar::default();
    let z = kolkata();
    import(&mut cal, GOOGLE, None, &z, 1_000).unwrap();
    // You edit the meeting today (after the file's LAST-MODIFIED) and assign it to Dad.
    let mut ptm = cal.events.iter().find(|e| e.uid == "ptm@school").unwrap().clone();
    ptm.title = "PTM – Dad goes".into();
    ptm.member = Some("Dad".into());
    cal.save(ptm, 1_900_000_000_000);
    let r = import(&mut cal, GOOGLE, Some("Aarav"), &z, 1_900_000_000_100).unwrap();
    assert_eq!(r.kept_yours, 1);
    let ptm = cal.events.iter().find(|e| e.uid == "ptm@school").unwrap();
    assert_eq!((ptm.title.as_str(), ptm.member.as_deref()), ("PTM – Dad goes", Some("Dad")));
}

#[test]
fn deleted_events_stay_deleted_unless_changed_later() {
    let mut cal = Calendar::default();
    let z = kolkata();
    import(&mut cal, GOOGLE, None, &z, 1_000).unwrap();
    let now = 1_800_000_000_000; // after the file's edits
    assert!(cal.delete("winter-break@school", now));
    let r = import(&mut cal, GOOGLE, None, &z, now + 1).unwrap();
    assert_eq!((r.still_deleted, r.added), (1, 0));
    assert!(!cal.events.iter().any(|e| e.uid == "winter-break@school"));

    // The school edits it after you deleted it → it comes back.
    let later = GOOGLE.replacen("LAST-MODIFIED:20261101T100000Z", "LAST-MODIFIED:20290101T000000Z", 1);
    let r = import(&mut cal, &later, None, &z, now + 2).unwrap();
    assert_eq!(r.added, 1);
    assert!(cal.deleted.is_empty());
}

#[test]
fn export_then_export_again_changes_nothing() {
    let z = kolkata();
    let mut cal = Calendar::default();
    let mut bday = ev("", "Riya's birthday 🎂", "2026-12-20");
    bday.repeat = Some("FREQ=YEARLY".into());
    bday.member = Some("Riya".into());
    cal.save(bday, 1_000);
    let mut dentist = ev("", "Dentist", "2026-12-08T16:30");
    dentist.end = Some("2026-12-08T17:15".into());
    dentist.notes = "Bring insurance card, old X-rays".into();
    cal.save(dentist, 1_000);
    let mut trip = ev("", "Goa trip", "2026-12-26");
    trip.end = Some("2026-12-30".into());
    cal.save(trip, 1_000);

    let (text, r) = export(&cal, None, None, "Family", &z, 5_000).unwrap();
    assert_eq!((r.added, r.total), (3, 3));
    assert!(text.contains("X-WR-CALNAME:Family"));
    assert!(text.contains("DTSTART:20261208T110000Z"), "one-off timed events are written in UTC");
    assert!(text.contains("DTEND;VALUE=DATE:20261231"), "last day 30th → exclusive end 31st");
    assert!(text.contains("DESCRIPTION:Bring insurance card\\, old X-rays"));
    assert!(text.lines().all(|l| l.trim_end_matches('\r').len() <= 75));

    let (text2, r2) = export(&cal, Some(&text), None, "Family", &z, 9_000).unwrap();
    assert_eq!((r2.added, r2.updated, r2.unchanged, r2.total), (0, 0, 3, 3));
    assert_eq!(text2.matches("BEGIN:VEVENT").count(), 3);

    // Round trip: importing our own file into an empty calendar gives the same events.
    let mut fresh = Calendar::default();
    import(&mut fresh, &text, None, &z, 9_000).unwrap();
    for e in &cal.events {
        let f = fresh.events.iter().find(|x| x.uid == e.uid).unwrap();
        assert!(f.same_content(e), "{e:?}\n{f:?}");
        assert_eq!(f.modified, e.modified);
    }
}

#[test]
fn export_updates_an_existing_file_without_losing_its_other_events() {
    let z = kolkata();
    let mut cal = Calendar::default();
    import(&mut cal, GOOGLE, None, &z, 1_000).unwrap();
    let now = 1_800_000_000_000;

    // Edit one, delete one, add one.
    let mut swim = cal.events.iter().find(|e| e.uid == "swim@club").unwrap().clone();
    swim.location = "City pool".into();
    cal.save(swim, now);
    cal.delete("winter-break@school", now);
    cal.save(ev("", "Piano recital", "2026-12-19T18:00"), now);

    // Meanwhile another app added an event to the file.
    let file = GOOGLE.replace("END:VCALENDAR", "BEGIN:VEVENT\r\nUID:from-phone\r\nDTSTART;VALUE=DATE:20261231\r\nSUMMARY:New Year's Eve party\r\nEND:VEVENT\r\nEND:VCALENDAR");

    let (out, r) = export(&cal, Some(&file), None, "ignored", &z, now + 1).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged, r.removed, r.kept_in_file), (1, 1, 1, 1, 1));
    assert!(out.contains("New Year's Eve party"), "events only in the file are kept");
    assert!(!out.contains("Winter break"), "deleted here → removed from the file");
    assert!(out.contains("LOCATION:City pool"));
    assert!(out.contains("RRULE:FREQ=WEEKLY;BYDAY=TU") && out.contains("DTSTART;TZID=Asia/Kolkata:20261215T100000"));
    assert!(out.contains("X-WR-CALNAME:School") && out.contains("BEGIN:VTIMEZONE"), "file's header and zones kept");
    assert!(out.contains("TRIGGER:-PT30M"), "alarm of the untouched meeting kept");
    assert_eq!(r.total, 4);
}

#[test]
fn export_keeps_newer_file_edits_and_can_export_one_person() {
    let z = kolkata();
    let mut cal = Calendar::default();
    import(&mut cal, GOOGLE, None, &z, 1_000).unwrap();
    // The file's meeting was edited after ours.
    let newer = GOOGLE.replacen("UID:ptm@school\r\nSUMMARY:Parent\\, teacher meeting", "UID:ptm@school\r\nSUMMARY:PTM (moved online)", 1).replace(
        "DESCRIPTION:Bring the\\nreport card\r\nLAST-MODIFIED:20261101T100000Z",
        "DESCRIPTION:Bring the\\nreport card\r\nLAST-MODIFIED:20300101T000000Z",
    );
    let (out, r) = export(&cal, Some(&newer), None, "x", &z, 2_000).unwrap();
    assert_eq!(r.newer_in_file, 1);
    assert!(out.contains("PTM (moved online)"));

    let mut mom = ev("", "Yoga", "2026-12-09T07:00");
    mom.member = Some("Mom".into());
    cal.save(mom, 3_000);
    let (out, r) = export(&cal, None, Some("Mom"), "Mom", &z, 4_000).unwrap();
    assert_eq!((r.added, r.total), (1, 1));
    assert!(out.contains("SUMMARY:Yoga") && !out.contains("Winter break"));
}

#[test]
fn deleting_a_repeating_event_removes_its_changed_instances() {
    let mut cal = Calendar::default();
    let mut weekly = ev("w1", "Swim", "2026-12-01T17:00");
    weekly.repeat = Some("FREQ=WEEKLY".into());
    cal.save(weekly, 10);
    let mut moved = ev("w1", "Swim (moved)", "2026-12-09T18:00");
    moved.recurrence_id = Some("2026-12-08T17:00".into());
    cal.save(moved, 11);
    assert_eq!(cal.events.len(), 2);
    cal.delete("w1", 12);
    assert!(cal.events.is_empty());
    assert_eq!(cal.deleted.len(), 2);
    // Saving it again un-deletes it.
    cal.save(ev("w1", "Swim", "2026-12-01T17:00"), 13);
    assert_eq!(cal.deleted.len(), 1);
}

#[test]
fn cancelled_instances_and_quoted_params_round_trip() {
    let z = kolkata();
    let file = "BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nUID:r1\nDTSTART;TZID=Asia/Kolkata:20261201T170000\nRRULE:FREQ=WEEKLY\nSUMMARY:Class\nEND:VEVENT\n\
BEGIN:VEVENT\nUID:r1\nRECURRENCE-ID;TZID=Asia/Kolkata:20261208T170000\nDTSTART;TZID=Asia/Kolkata:20261208T170000\nSTATUS:CANCELLED\nSUMMARY:Class\nEND:VEVENT\nEND:VCALENDAR\n";
    let mut cal = Calendar::default();
    let r = import(&mut cal, file, None, &z, 1).unwrap();
    assert_eq!(r.added, 2, "the master and its cancelled instance are separate");
    let inst = cal.events.iter().find(|e| e.recurrence_id.is_some()).unwrap();
    assert!(inst.cancelled);
    assert_eq!(inst.key(), "r1#2026-12-08T17:00");
    let (out, _) = export(&cal, None, None, "x", &z, 2).unwrap();
    assert!(out.contains("RECURRENCE-ID;TZID=Asia/Kolkata:20261208T170000") && out.contains("STATUS:CANCELLED"));
}

#[test]
fn calendar_json_is_stable() {
    let mut cal = Calendar::default();
    cal.save(ev("a", "A", "2026-01-01"), 5);
    let json = serde_json::to_string(&cal).unwrap();
    assert!(json.contains("\"allDay\":true") && json.contains("\"recurrenceId\":null"));
    let back: Calendar = serde_json::from_str(&json).unwrap();
    assert_eq!(back.events, cal.events);
    // Old or partial files load with defaults.
    let partial: Calendar = serde_json::from_str(r#"{"events":[{"uid":"x","title":"T","start":"2026-01-01"}]}"#).unwrap();
    assert_eq!(partial.events[0].title, "T");
}

// ----------------------------------------------------------------- reminders

#[test]
fn reminder_text_round_trips() {
    for (minutes, text) in [(0, "PT0S"), (15, "-PT15M"), (60, "-PT1H"), (90, "-PT1H30M"), (1440, "-P1D"), (2340, "-P1DT15H"), (10080, "-P7D"), (-540, "PT9H")] {
        assert_eq!(ics::trigger_text(minutes), text);
        assert_eq!(-time::parse_duration(text).unwrap().num_seconds() / 60, minutes as i64, "{text}");
    }
}

#[test]
fn reminders_are_written_read_back_and_keep_odd_alarms_untouched() {
    let z = kolkata();
    let mut e = ev("a1", "Dentist", "2026-12-10T16:30");
    e.alarms = vec![60, 10];
    let mut day = ev("a2", "School trip", "2026-12-11");
    day.alarms = vec![900, -540]; // 9 am the day before, and 9 am on the day
    let cal = Calendar { events: vec![e.clone(), day.clone()], ..Default::default() };
    let (text, _) = export(&cal, None, None, "x", &z, 5).unwrap();
    assert!(text.contains("TRIGGER:-PT1H") && text.contains("TRIGGER:-PT10M") && text.contains("TRIGGER:-PT15H") && text.contains("TRIGGER:PT9H"));
    assert_eq!(text.matches("BEGIN:VALARM").count(), 4);

    let mut back = Calendar::default();
    import(&mut back, &text, None, &z, 6).unwrap();
    let get = |c: &Calendar, u: &str| c.events.iter().find(|e| e.uid == u).unwrap().clone();
    assert_eq!(get(&back, "a1").alarms, vec![60, 10]);
    assert_eq!(get(&back, "a2").alarms, vec![900, -540]);
    // Importing what we exported changes nothing, and neither does exporting it again.
    let r = import(&mut back, &text, None, &z, 7).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged), (0, 0, 2));

    // An e-mail alarm and one at a fixed time are not understood: kept exactly as written.
    let odd = "BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nUID:o1\nDTSTART:20261210T100000Z\nSUMMARY:Odd\nBEGIN:VALARM\nACTION:EMAIL\nTRIGGER:-PT5M\nSUMMARY:x\nDESCRIPTION:x\nEND:VALARM\nBEGIN:VALARM\nACTION:DISPLAY\nTRIGGER;VALUE=DATE-TIME:20261210T080000Z\nEND:VALARM\nBEGIN:VALARM\nACTION:DISPLAY\nTRIGGER:-PT20M\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR\n";
    let mut c = Calendar::default();
    import(&mut c, odd, None, &z, 1).unwrap();
    let o = &c.events[0];
    assert_eq!(o.alarms, vec![20]);
    assert_eq!(o.extra.iter().filter(|l| *l == "BEGIN:VALARM").count(), 2);
    let (out, _) = export(&c, None, None, "x", &z, 2).unwrap();
    assert!(out.contains("ACTION:EMAIL") && out.contains("TRIGGER;VALUE=DATE-TIME:20261210T080000Z") && out.contains("TRIGGER:-PT20M"));
}

#[test]
fn changing_only_a_reminder_updates_the_file() {
    let z = kolkata();
    let mut cal = Calendar::default();
    cal.save(ev("a1", "Dentist", "2026-12-10T16:30"), 100);
    let (text, _) = export(&cal, None, None, "x", &z, 101).unwrap();
    let mut e = cal.events[0].clone();
    e.alarms = vec![30];
    cal.save(e, 200);
    let (text2, r) = export(&cal, Some(&text), None, "x", &z, 201).unwrap();
    assert_eq!((r.updated, r.unchanged), (1, 0));
    assert!(text2.contains("TRIGGER:-PT30M"));
}

// ----------------------------------------------------------------- sources (subscriptions, holidays, bills)

fn source(id: &str, kind: &str) -> Source {
    Source { id: id.into(), kind: kind.into(), name: id.into(), ..Default::default() }
}

#[test]
fn a_source_mirrors_its_events_and_running_it_twice_changes_nothing() {
    let mut cal = Calendar::default();
    cal.save(ev("mine", "My own event", "2026-12-01"), 1);
    let s = Source { alarms: vec![60, 60, 1440], member: Some("Aarav".into()), ..source("sub-1", "url") };
    let feed = vec![ev("h1", "Term starts", "2026-12-14T09:00"), ev("h2", "Sports day", "2026-12-20T10:00"), ev("h3", "Exams", "2027-01-05")];

    let r = sync_source(&mut cal, &s, feed.clone(), 10);
    assert_eq!((r.added, r.updated, r.unchanged, r.removed), (3, 0, 0, 0));
    let e = cal.events.iter().find(|e| e.title == "Sports day").unwrap();
    assert_eq!(e.uid, "sub-1|h2", "stored under the source's own namespace");
    assert_eq!((e.source.as_str(), e.member.as_deref(), e.alarms.clone()), ("sub-1", Some("Aarav"), vec![1440, 60]));
    assert_eq!(cal.sources[0].count, 3);
    assert!(cal.events.iter().find(|e| e.title == "Exams").unwrap().alarms.is_empty(), "all-day feed events get no 'minutes before' reminder");

    let r = sync_source(&mut cal, &s, feed.clone(), 20);
    assert_eq!((r.added, r.updated, r.unchanged, r.removed), (0, 0, 3, 0));
    assert_eq!(cal.events.iter().find(|e| e.title == "Sports day").unwrap().modified, 10, "untouched events keep their time");

    // The feed renames one, drops one and adds one.
    let feed2 = vec![ev("h1", "Term starts (moved)", "2026-12-15T09:00"), ev("h2", "Sports day", "2026-12-20T10:00"), ev("h4", "Trip", "2027-02-01")];
    let r = sync_source(&mut cal, &s, feed2, 30);
    assert_eq!((r.added, r.updated, r.unchanged, r.removed), (1, 1, 1, 1));
    assert!(cal.events.iter().any(|e| e.title == "Term starts (moved)") && !cal.events.iter().any(|e| e.title == "Exams"));
    assert!(cal.events.iter().any(|e| e.uid == "mine"), "your own events are never touched");
    assert!(cal.deleted.iter().any(|t| t.key == "sub-1|h3"));

    // The event comes back later: the tombstone does not hold it back.
    let feed3 = vec![ev("h3", "Exams", "2027-01-05")];
    sync_source(&mut cal, &s, feed3, 40);
    assert!(cal.events.iter().any(|e| e.uid == "sub-1|h3") && !cal.deleted.iter().any(|t| t.key == "sub-1|h3"));
    assert!(cal.is_read_only("sub-1|h3") && !cal.is_read_only("mine"));
}

#[test]
fn two_sources_with_the_same_event_id_do_not_clash() {
    let mut cal = Calendar::default();
    sync_source(&mut cal, &source("a", "url"), vec![ev("x", "From A", "2026-12-01")], 1);
    sync_source(&mut cal, &source("b", "url"), vec![ev("x", "From B", "2026-12-02")], 2);
    assert_eq!(cal.events.len(), 2);
    sync_source(&mut cal, &source("a", "url"), vec![], 3);
    assert_eq!(cal.events.len(), 1);
    assert_eq!(cal.events[0].title, "From B");
    assert_eq!(cal.remove_source("b", 4), 1);
    assert!(cal.events.is_empty() && cal.sources.iter().all(|s| s.id != "b"));
}

#[test]
fn bills_keep_their_own_reminders_but_feeds_use_the_source_setting() {
    let mut cal = Calendar::default();
    let mut bill = ev("b1", "Electricity", "2026-12-15");
    bill.alarms = vec![4320, -540];
    sync_source(&mut cal, &Source { alarms: vec![5], ..source("bills", "bills") }, vec![bill.clone()], 1);
    assert_eq!(cal.events[0].alarms, vec![4320, -540]);
    let mut feed_event = ev("f1", "Fete", "2026-12-16T11:00");
    feed_event.alarms = vec![999];
    sync_source(&mut cal, &Source { alarms: vec![30], ..source("sub-9", "url") }, vec![feed_event], 2);
    assert_eq!(cal.events.iter().find(|e| e.source == "sub-9").unwrap().alarms, vec![30], "the feed's own alarms are ignored");
}

#[test]
fn export_includes_sources_only_when_asked_and_removes_what_left_a_source() {
    let z = kolkata();
    let mut cal = Calendar::default();
    cal.save(ev("mine", "Mine", "2026-12-01"), 1);
    let bills = source("bills", "bills");
    sync_source(&mut cal, &bills, vec![ev("b-1", "Rent", "2026-12-05"), ev("b-2", "Phone", "2026-12-09")], 10);

    let (own_only, r) = export(&cal, None, None, "x", &z, 11).unwrap();
    assert_eq!(r.total, 1);
    assert!(!own_only.contains("Rent"));

    let with = vec!["bills".to_string()];
    let (file, r) = export_with(&cal, None, None, &with, "x", &z, 12).unwrap();
    assert_eq!((r.added, r.total), (3, 3));

    // Rent is paid: it leaves the bills source, then the next export removes it from the file.
    sync_source(&mut cal, &bills, vec![ev("b-2", "Phone", "2026-12-09"), ev("b-3", "Rent", "2027-01-05")], 20);
    let (file2, r) = export_with(&cal, Some(&file), None, &with, "x", &z, 21).unwrap();
    assert_eq!((r.added, r.removed, r.unchanged), (1, 1, 2));
    assert!(file2.contains("2027") && !file2.contains("DTSTART;VALUE=DATE:20261205"));
    // Run again: nothing to do.
    let (_, r) = export_with(&cal, Some(&file2), None, &with, "x", &z, 22).unwrap();
    assert_eq!((r.added, r.updated, r.removed), (0, 0, 0));
}

// ----------------------------------------------------------------- birthdays and anniversaries from contacts

const VCF: &str = "BEGIN:VCARD\r\nVERSION:3.0\r\nUID:urn:uuid:1111\r\nFN:Aarav Sharma\r\nN:Sharma;Aarav;;;\r\nBDAY:2014-04-12\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Nani\r\nBDAY;X-APPLE-OMIT-YEAR=1604:1604-08-03\r\nitem1.X-ABDATE;type=pointer:1975-06-05\r\nitem1.X-ABLabel:_$!<Anniversary>!$_\r\nitem2.X-ABDATE:2001-01-01\r\nitem2.X-ABLabel:Other\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Leap\\, Baby\r\nBDAY:20160229\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:4.0\r\nN:Rao;Meera;;Dr.;\r\nBDAY:--1225\r\nANNIVERSARY:20100214\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:2.1\r\nFN;ENCODING=QUOTED-PRINTABLE;CHARSET=UTF-8:Jos=C3=A9 =\r\nGarc=C3=ADa\r\nBDAY:19900101\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:3.0\r\nFN:No Dates\r\nTEL:123\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Bad Date\r\nBDAY:someday\r\nEND:VCARD\r\n";

#[test]
fn reads_birthdays_and_anniversaries_from_contacts() {
    let p = contacts::parse_vcards(VCF);
    assert_eq!(p.scanned, 7);
    let by = |n: &str| p.contacts.iter().find(|c| c.name == n).unwrap_or_else(|| panic!("{n} missing: {:?}", p.contacts.iter().map(|c| &c.name).collect::<Vec<_>>())).clone();
    let d = |y: Option<i32>, m, day| Some(contacts::DatePart { year: y, month: m, day });
    assert_eq!(by("Aarav Sharma").birthday, d(Some(2014), 4, 12));
    assert_eq!(by("Aarav Sharma").uid, "1111", "urn:uuid: prefix removed");
    assert_eq!(by("Nani").birthday, d(None, 8, 3), "Apple's “year unknown” marker");
    assert_eq!(by("Nani").anniversary, d(Some(1975), 6, 5), "only the date labelled Anniversary");
    assert_eq!(by("Leap, Baby").birthday, d(Some(2016), 2, 29));
    let meera = by("Dr. Meera Rao");
    assert_eq!((meera.birthday, meera.anniversary), (d(None, 12, 25), d(Some(2010), 2, 14)));
    assert_eq!(by("José García").birthday, d(Some(1990), 1, 1), "old quoted-printable cards");
    assert!(p.contacts.iter().all(|c| c.name != "No Dates" && c.name != "Bad Date"));
    assert_eq!(p.problems.len(), 1);
    assert!(p.problems[0].starts_with("Bad Date:"), "{:?}", p.problems);
}

#[test]
fn contact_dates_are_never_guessed() {
    use contacts::parse_loose_date as p;
    assert_eq!(p("1990-04-03").unwrap().month, 4);
    assert_eq!(p("25/12/1990").unwrap().day, 25, "25 can only be the day");
    assert_eq!(p("12/25/1990").unwrap().day, 25, "…and here too");
    assert!(p("03/04/1990").unwrap_err().contains("day/month or month/day"));
    assert_eq!(p("05/05/1990").unwrap().month, 5, "same either way");
    let d = p("12 April 1990").unwrap();
    assert_eq!((d.year, d.month, d.day), (Some(1990), 4, 12));
    let d = p("Apr 12, 1990").unwrap();
    assert_eq!((d.year, d.month, d.day), (Some(1990), 4, 12));
    let d = p("12-Apr").unwrap();
    assert_eq!((d.year, d.month, d.day), (None, 4, 12));
    assert!(p("31 April 1990").is_err() && p("2019-02-30").is_err() && p("hello").is_err());
    assert!(contacts::parse_iso_date("2019-02-29", false).is_some(), "29 Feb is allowed (leap years vary)");
}

#[test]
fn reads_a_csv_list() {
    let csv = "\u{feff}First Name,Last Name,Birthday,Anniversary\r\nAarav,Sharma,2014-04-12,\r\n\"Riya\",\"Sharma, Jr\",03/04/2016,\r\nMeera,Rao,--12-25,2010-02-14\r\nNobody,Here,,\r\n";
    let p = contacts::parse_csv(csv).unwrap();
    assert_eq!(p.scanned, 4);
    assert_eq!(p.contacts.len(), 2);
    assert_eq!(p.contacts[1].name, "Meera Rao");
    assert_eq!(p.problems.len(), 1);
    assert!(p.problems[0].starts_with("Riya Sharma, Jr:") && p.problems[0].contains("day/month or month/day"), "{:?}", p.problems);
    let semi = contacts::parse_csv("Name;Birthday\nAarav;2014-04-12\n").unwrap();
    assert_eq!(semi.contacts.len(), 1, "semicolon lists (some countries' Excel)");
    assert!(contacts::parse_csv("Foo,Bar\n1,2\n").unwrap_err().to_string().contains("Birthday or Anniversary"));
}

#[test]
fn contact_import_is_an_update() {
    let mut cal = Calendar::default();
    let r = contacts::import(&mut cal, VCF, false, &[-540], None, 1000).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged, r.scanned), (7, 0, 0, 7), "{r:?}");
    assert_eq!(r.ignored, 1);
    let aarav = cal.events.iter().find(|e| e.uid == "people-1111-birthday").unwrap().clone();
    assert_eq!((aarav.title.as_str(), aarav.start.as_str(), aarav.repeat.as_deref(), aarav.kind.as_str(), aarav.alarms.clone()), ("Aarav Sharma's birthday", "2014-04-12", Some("FREQ=YEARLY"), "birthday", vec![-540]));
    let nani = cal.events.iter().find(|e| e.title == "Nani's birthday").unwrap();
    assert!(nani.no_year && nani.start == "1904-08-03");
    let leap = cal.events.iter().find(|e| e.title == "Leap, Baby's birthday").unwrap();
    assert_eq!(leap.repeat.as_deref(), Some("FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1"));

    // Again: nothing changes.
    let r = contacts::import(&mut cal, VCF, false, &[], None, 2000).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged), (0, 0, 7));

    // You add a note, remove a reminder, and delete one; then the contact's date is corrected.
    let mut mine = cal.events.iter().find(|e| e.uid == "people-1111-birthday").unwrap().clone();
    mine.notes = "Cake: chocolate".into();
    mine.alarms = vec![1440];
    cal.save(mine, 3000);
    cal.delete(&cal.events.iter().find(|e| e.title == "Nani's anniversary").unwrap().key(), 3001);
    let fixed = VCF.replace("2014-04-12", "2014-04-13");
    let r = contacts::import(&mut cal, &fixed, false, &[-540], None, 4000).unwrap();
    assert_eq!((r.added, r.updated, r.unchanged, r.still_deleted), (0, 1, 5, 1), "{r:?}");
    let aarav = cal.events.iter().find(|e| e.uid == "people-1111-birthday").unwrap();
    assert_eq!(aarav.start, "2014-04-13", "the contact's new date");
    assert_eq!((aarav.notes.as_str(), aarav.alarms.clone()), ("Cake: chocolate", vec![1440]), "your own changes are kept");
    assert!(!cal.events.iter().any(|e| e.title == "Nani's anniversary"), "deleted stays deleted");

    // Round trip through a calendar file keeps the kind.
    let (text, _) = export(&cal, None, None, "x", &kolkata(), 5000).unwrap();
    assert!(text.contains("X-FAMJAM-KIND:birthday") && text.contains("X-FAMJAM-NOYEAR:1") && text.contains("RRULE:FREQ=YEARLY"));
    let mut other = Calendar::default();
    import(&mut other, &text, None, &kolkata(), 6000).unwrap();
    assert!(other.events.iter().any(|e| e.kind == "anniversary") && other.events.iter().any(|e| e.no_year));
}
