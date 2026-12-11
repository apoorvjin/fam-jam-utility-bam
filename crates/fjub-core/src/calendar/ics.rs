//! Reading and writing iCalendar (.ics) files, the format Google Calendar, Apple
//! Calendar, Outlook and school/club calendars use.
//!
//! Anything this app does not understand (alarms, attendees, colours…) is kept
//! line-for-line so an export never loses information.

use std::collections::HashMap;

use super::time::{self, FallbackOffsets, When, Zone};
use super::Event;
use crate::{Error, Result};

/// One unfolded content line: `NAME;PARAM=VALUE:value`.
#[derive(Clone, Debug, PartialEq)]
pub struct Line {
    pub name: String,
    pub params: Vec<(String, String)>,
    pub value: String,
    pub raw: String,
}

impl Line {
    pub fn param(&self, name: &str) -> Option<&str> {
        self.params.iter().find(|(k, _)| k.eq_ignore_ascii_case(name)).map(|(_, v)| v.as_str())
    }
}

/// Join folded lines (a line starting with a space or tab continues the previous one).
pub fn unfold(text: &str) -> Vec<String> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
    let mut out: Vec<String> = Vec::new();
    for line in text.split('\n') {
        let line = line.strip_suffix('\r').unwrap_or(line);
        if let Some(rest) = line.strip_prefix([' ', '\t']) {
            if let Some(last) = out.last_mut() {
                last.push_str(rest);
                continue;
            }
        }
        if !line.trim().is_empty() {
            out.push(line.to_string());
        }
    }
    out
}

pub fn parse_line(raw: &str) -> Option<Line> {
    // The value starts at the first ':' that is not inside a quoted parameter.
    let mut in_quotes = false;
    let mut split = None;
    for (i, c) in raw.char_indices() {
        match c {
            '"' => in_quotes = !in_quotes,
            ':' if !in_quotes => {
                split = Some(i);
                break;
            }
            _ => {}
        }
    }
    let i = split?;
    let (head, value) = (&raw[..i], &raw[i + 1..]);
    let mut parts = Vec::new();
    let mut cur = String::new();
    in_quotes = false;
    for c in head.chars() {
        match c {
            '"' => {
                in_quotes = !in_quotes;
                cur.push(c);
            }
            ';' if !in_quotes => parts.push(std::mem::take(&mut cur)),
            _ => cur.push(c),
        }
    }
    parts.push(cur);
    let name = parts.first()?.trim().to_ascii_uppercase();
    if name.is_empty() {
        return None;
    }
    let params = parts[1..]
        .iter()
        .filter_map(|p| p.split_once('=').map(|(k, v)| (k.trim().to_ascii_uppercase(), v.trim().trim_matches('"').to_string())))
        .collect();
    Some(Line { name, params, value: value.to_string(), raw: raw.to_string() })
}

pub fn unescape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars();
    while let Some(c) = chars.next() {
        if c == '\\' {
            match chars.next() {
                Some('n') | Some('N') => out.push('\n'),
                Some(o) => out.push(o),
                None => out.push('\\'),
            }
        } else {
            out.push(c);
        }
    }
    out
}

pub fn escape(s: &str) -> String {
    s.replace('\\', "\\\\").replace(';', "\\;").replace(',', "\\,").replace("\r\n", "\\n").replace('\n', "\\n")
}

/// Fold a line at 75 bytes without splitting a UTF-8 character.
pub fn fold(line: &str) -> String {
    if line.len() <= 75 {
        return line.to_string();
    }
    let mut out = String::new();
    let mut count = 0;
    for c in line.chars() {
        let n = c.len_utf8();
        if count + n > 75 {
            out.push_str("\r\n ");
            count = 1;
        }
        out.push(c);
        count += n;
    }
    out
}

/// A parsed component, keeping its unfolded lines so it can be written back untouched.
#[derive(Clone, Debug, Default)]
pub struct Component {
    pub name: String,
    pub props: Vec<Line>,
    pub children: Vec<Component>,
    pub raw: Vec<String>,
}

fn parse_components(lines: &[String]) -> Result<Vec<Component>> {
    let mut stack: Vec<Component> = Vec::new();
    let mut roots = Vec::new();
    for raw in lines {
        let Some(line) = parse_line(raw) else { continue };
        if line.name == "BEGIN" {
            stack.push(Component { name: line.value.trim().to_ascii_uppercase(), ..Default::default() });
            for c in stack.iter_mut() {
                c.raw.push(raw.clone());
            }
        } else if line.name == "END" {
            for c in stack.iter_mut() {
                c.raw.push(raw.clone());
            }
            let Some(done) = stack.pop() else { continue };
            match stack.last_mut() {
                Some(parent) => parent.children.push(done),
                None => roots.push(done),
            }
        } else {
            for c in stack.iter_mut() {
                c.raw.push(raw.clone());
            }
            if let Some(c) = stack.last_mut() {
                c.props.push(line);
            }
        }
    }
    // Be forgiving with files that end without END lines.
    while let Some(done) = stack.pop() {
        match stack.last_mut() {
            Some(parent) => parent.children.push(done),
            None => roots.push(done),
        }
    }
    Ok(roots)
}

/// One entry of a calendar file, in file order.
#[allow(clippy::large_enum_variant)]
#[derive(Clone, Debug)]
pub enum Item {
    /// Time zone definitions and anything else that is not an event: kept as-is.
    Other(Vec<String>),
    /// An event, with its original lines.
    Event { raw: Vec<String>, event: Event },
}

#[derive(Clone, Debug, Default)]
pub struct Document {
    /// Lines of VCALENDAR itself (VERSION, PRODID, X-WR-CALNAME…).
    pub header: Vec<String>,
    pub items: Vec<Item>,
}

impl Document {
    pub fn events(&self) -> impl Iterator<Item = &Event> {
        self.items.iter().filter_map(|i| match i {
            Item::Event { event, .. } => Some(event),
            Item::Other(_) => None,
        })
    }
}

pub fn parse(text: &str, zone: &Zone) -> Result<Document> {
    let lines = unfold(text);
    let roots = parse_components(&lines)?;
    let cals: Vec<&Component> = roots.iter().filter(|c| c.name == "VCALENDAR").collect();
    if cals.is_empty() {
        return Err(Error::invalid("This is not a calendar file (.ics). Export it again from your calendar app and try once more."));
    }
    let mut doc = Document { header: cals[0].props.iter().map(|l| l.raw.clone()).collect(), items: Vec::new() };

    // Fixed offsets from the file's own time zone definitions, for TZIDs we don't know by name.
    let mut fallback: FallbackOffsets = HashMap::new();
    for cal in &cals {
        for tz in cal.children.iter().filter(|c| c.name == "VTIMEZONE") {
            let Some(id) = tz.props.iter().find(|l| l.name == "TZID") else { continue };
            let std = tz.children.iter().find(|c| c.name == "STANDARD").or(tz.children.first());
            if let Some(off) = std.and_then(|s| s.props.iter().find(|l| l.name == "TZOFFSETTO")).and_then(|l| time::parse_offset(&l.value)) {
                fallback.insert(id.value.trim().to_string(), off);
            }
        }
    }

    for cal in cals {
        for child in &cal.children {
            if child.name == "VEVENT" {
                if let Some(event) = event_from(child, zone, &fallback) {
                    doc.items.push(Item::Event { raw: child.raw.clone(), event });
                }
            } else {
                doc.items.push(Item::Other(child.raw.clone()));
            }
        }
    }
    Ok(doc)
}

fn read_when(line: &Line, zone: &Zone, fallback: &FallbackOffsets) -> Option<When> {
    let is_date = line.param("VALUE").is_some_and(|v| v.eq_ignore_ascii_case("DATE"));
    time::read_ics_time(&line.value, is_date, line.param("TZID"), zone, fallback)
}

/// A stable id for events that come without a UID, so importing the same file again
/// updates them instead of adding copies.
fn synthetic_uid(summary: &str, dtstart: &str) -> String {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in summary.trim().to_lowercase().bytes().chain([0]).chain(dtstart.trim().bytes()) {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    format!("famjam-{h:016x}")
}

const MANAGED: &[&str] = &[
    "UID", "SUMMARY", "DTSTART", "DTEND", "DURATION", "LOCATION", "DESCRIPTION", "RRULE", "EXDATE", "RECURRENCE-ID",
    "LAST-MODIFIED", "CREATED", "DTSTAMP", "SEQUENCE", "X-FAMJAM-MEMBER", "X-FAMJAM-KIND", "X-FAMJAM-NOYEAR",
];

/// Minutes before the start for a plain "pop up a message N before" alarm.
/// Anything fancier (e-mail, repeating, at a fixed time, relative to the end) is not
/// understood, so it returns None and the alarm is kept as it was.
fn alarm_minutes(a: &Component) -> Option<i32> {
    let get = |n: &str| a.props.iter().find(|l| l.name == n);
    if !matches!(get("ACTION")?.value.trim().to_ascii_uppercase().as_str(), "DISPLAY" | "AUDIO") {
        return None;
    }
    if get("REPEAT").is_some() || get("DURATION").is_some() || !a.children.is_empty() {
        return None;
    }
    let t = get("TRIGGER")?;
    if t.param("VALUE").is_some_and(|v| v.eq_ignore_ascii_case("DATE-TIME")) || t.param("RELATED").is_some_and(|v| v.eq_ignore_ascii_case("END")) {
        return None;
    }
    let secs = time::parse_duration(&t.value)?.num_seconds();
    let minutes = -secs / 60;
    (minutes.abs() <= 366 * 1440).then_some(minutes as i32)
}

/// `-PT15M`-style text for "N minutes before the start" (negative N = after the start).
pub fn trigger_text(minutes: i32) -> String {
    if minutes == 0 {
        return "PT0S".into();
    }
    let a = minutes.unsigned_abs();
    let (d, h, m) = (a / 1440, (a % 1440) / 60, a % 60);
    let mut s = String::from(if minutes > 0 { "-P" } else { "P" });
    if d > 0 {
        s.push_str(&format!("{d}D"));
    }
    if h > 0 || m > 0 {
        s.push('T');
        if h > 0 {
            s.push_str(&format!("{h}H"));
        }
        if m > 0 {
            s.push_str(&format!("{m}M"));
        }
    }
    s
}

pub fn alarm_lines(minutes: i32, title: &str) -> Vec<String> {
    vec![
        "BEGIN:VALARM".into(),
        "ACTION:DISPLAY".into(),
        format!("DESCRIPTION:{}", escape(if title.trim().is_empty() { "Reminder" } else { title })),
        format!("TRIGGER:{}", trigger_text(minutes)),
        "END:VALARM".into(),
    ]
}

fn event_from(c: &Component, zone: &Zone, fallback: &FallbackOffsets) -> Option<Event> {
    let get = |n: &str| c.props.iter().find(|l| l.name == n);
    let start_line = get("DTSTART")?;
    let start = read_when(start_line, zone, fallback)?;
    let title = get("SUMMARY").map(|l| unescape(&l.value)).unwrap_or_default();
    let uid = get("UID").map(|l| l.value.trim().to_string()).filter(|u| !u.is_empty()).unwrap_or_else(|| synthetic_uid(&title, &start_line.value));

    let all_day = matches!(start, When::Day(_));
    let end = match (get("DTEND").and_then(|l| read_when(l, zone, fallback)), get("DURATION").and_then(|l| time::parse_duration(&l.value))) {
        (Some(e), _) => Some(e),
        (None, Some(d)) => Some(match start {
            When::Day(s) => When::Day(s + d),
            When::At(s) => When::At(s + d),
        }),
        _ => None,
    };
    // Files use an exclusive end for all-day events; the app shows the last day.
    let end = match (start, end) {
        (When::Day(s), Some(When::Day(e))) => {
            let last = e.pred_opt().unwrap_or(e);
            (last > s).then_some(When::Day(last))
        }
        (When::At(s), Some(When::At(e))) => (e > s).then_some(When::At(e)),
        (When::Day(_), Some(When::At(e))) => Some(When::Day(e.date())).filter(|d| d.date() > start.date()),
        _ => None,
    };

    let mut skip = Vec::new();
    for l in c.props.iter().filter(|l| l.name == "EXDATE") {
        let is_date = l.param("VALUE").is_some_and(|v| v.eq_ignore_ascii_case("DATE"));
        for v in l.value.split(',') {
            if let Some(w) = time::read_ics_time(v, is_date, l.param("TZID"), zone, fallback) {
                skip.push(w.text());
            }
        }
    }

    let mut extra: Vec<String> = c
        .props
        .iter()
        .filter(|l| !MANAGED.contains(&l.name.as_str()) && !(l.name == "STATUS" && l.value.trim().eq_ignore_ascii_case("CANCELLED")))
        .map(|l| l.raw.clone())
        .collect();
    let mut alarms: Vec<i32> = Vec::new();
    for child in &c.children {
        match (child.name.as_str() == "VALARM").then(|| alarm_minutes(child)).flatten() {
            Some(m) => alarms.push(m),
            None => extra.extend(child.raw.iter().cloned()),
        }
    }
    alarms.sort_unstable_by(|a, b| b.cmp(a));
    alarms.dedup();

    Some(Event {
        uid,
        recurrence_id: get("RECURRENCE-ID").and_then(|l| read_when(l, zone, fallback)).map(|w| w.text()),
        title,
        all_day,
        start: start.text(),
        end: end.map(|e| e.text()),
        location: get("LOCATION").map(|l| unescape(&l.value)).unwrap_or_default(),
        notes: get("DESCRIPTION").map(|l| unescape(&l.value)).unwrap_or_default(),
        member: get("X-FAMJAM-MEMBER").map(|l| unescape(&l.value)).filter(|m| !m.trim().is_empty()),
        repeat: get("RRULE").map(|l| l.value.trim().to_string()).filter(|r| !r.is_empty()),
        skip,
        cancelled: get("STATUS").is_some_and(|l| l.value.trim().eq_ignore_ascii_case("CANCELLED")),
        alarms,
        kind: get("X-FAMJAM-KIND").map(|l| l.value.trim().to_ascii_lowercase()).filter(|k| matches!(k.as_str(), "birthday" | "anniversary" | "bill" | "holiday")).unwrap_or_default(),
        no_year: get("X-FAMJAM-NOYEAR").is_some_and(|l| l.value.trim() == "1"),
        source: String::new(),
        extra,
        created: get("CREATED").and_then(|l| time::stamp_to_ms(&l.value)).unwrap_or(0),
        modified: get("LAST-MODIFIED").and_then(|l| time::stamp_to_ms(&l.value)).unwrap_or(0),
    })
}

/// The VEVENT lines (unfolded) for an app event.
pub fn event_lines(e: &Event, zone: &Zone, now: i64) -> Vec<String> {
    let mut out = vec!["BEGIN:VEVENT".to_string(), format!("UID:{}", e.uid), format!("DTSTAMP:{}", time::ms_to_stamp(now))];
    if e.created > 0 {
        out.push(format!("CREATED:{}", time::ms_to_stamp(e.created)));
    }
    if e.modified > 0 {
        out.push(format!("LAST-MODIFIED:{}", time::ms_to_stamp(e.modified)));
    }
    out.push(format!("SUMMARY:{}", escape(&e.title)));
    let keep_zone = e.repeat.is_some() || e.recurrence_id.is_some();
    if let Some(start) = When::parse(&e.start) {
        out.push(format!("DTSTART{}", time::write_ics_time(start, zone, keep_zone)));
        let end = e.end.as_deref().and_then(When::parse);
        match (start, end) {
            (When::Day(s), Some(When::Day(last))) if last >= s => out.push(format!("DTEND{}", time::write_ics_time(When::Day(last.succ_opt().unwrap_or(last)), zone, false))),
            (When::Day(s), _) => out.push(format!("DTEND{}", time::write_ics_time(When::Day(s.succ_opt().unwrap_or(s)), zone, false))),
            (When::At(_), Some(When::At(t))) => out.push(format!("DTEND{}", time::write_ics_time(When::At(t), zone, keep_zone))),
            _ => {}
        }
    }
    if let Some(r) = e.recurrence_id.as_deref().and_then(When::parse) {
        out.push(format!("RECURRENCE-ID{}", time::write_ics_time(r, zone, true)));
    }
    if let Some(rule) = &e.repeat {
        out.push(format!("RRULE:{rule}"));
    }
    for s in e.skip.iter().filter_map(|s| When::parse(s)) {
        out.push(format!("EXDATE{}", time::write_ics_time(s, zone, keep_zone)));
    }
    if !e.location.is_empty() {
        out.push(format!("LOCATION:{}", escape(&e.location)));
    }
    if !e.notes.is_empty() {
        out.push(format!("DESCRIPTION:{}", escape(&e.notes)));
    }
    if e.cancelled {
        out.push("STATUS:CANCELLED".into());
    }
    if let Some(m) = &e.member {
        out.push(format!("X-FAMJAM-MEMBER:{}", escape(m)));
    }
    if !e.kind.is_empty() {
        out.push(format!("X-FAMJAM-KIND:{}", e.kind));
    }
    if e.no_year {
        out.push("X-FAMJAM-NOYEAR:1".into());
    }
    out.extend(e.extra.iter().cloned());
    for m in &e.alarms {
        out.extend(alarm_lines(*m, &e.title));
    }
    out.push("END:VEVENT".into());
    out
}

pub fn default_header(name: &str) -> Vec<String> {
    vec![
        "VERSION:2.0".into(),
        "PRODID:-//Fam Jam//Utility Bam//EN".into(),
        "CALSCALE:GREGORIAN".into(),
        "METHOD:PUBLISH".into(),
        format!("X-WR-CALNAME:{}", escape(name)),
    ]
}

/// Join unfolded lines into a file: folded, CRLF line endings.
pub fn render(header: &[String], blocks: &[Vec<String>]) -> String {
    let mut out = String::from("BEGIN:VCALENDAR\r\n");
    for l in header.iter().chain(blocks.iter().flatten()) {
        out.push_str(&fold(l));
        out.push_str("\r\n");
    }
    out.push_str("END:VCALENDAR\r\n");
    out
}
