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
    assert!(ptm.extra.iter().any(|l| l == "BEGIN:VALARM") && ptm.extra.iter().any(|l| l.starts_with("ATTENDEE;CN=\"Ms. Rao: Class 5\"")));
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
