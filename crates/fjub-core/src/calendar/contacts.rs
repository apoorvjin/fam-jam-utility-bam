//! Birthdays and anniversaries from a contact list (.vcf from phones, Google or
//! Apple Contacts; or a .csv). Importing is an update: the same person always maps to
//! the same event, so importing again changes dates and names but keeps anything you
//! added yourself (reminders, notes, who it belongs to) and anything you deleted.

use super::{ics, merge_events, Calendar, Event, ImportReport};
use crate::{Error, Result};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct DatePart {
    pub year: Option<i32>,
    pub month: u32,
    pub day: u32,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Contact {
    pub uid: String,
    pub name: String,
    pub birthday: Option<DatePart>,
    pub anniversary: Option<DatePart>,
}

#[derive(Debug, Default)]
pub struct Parsed {
    /// Contacts that have at least one date.
    pub contacts: Vec<Contact>,
    /// Contacts or rows looked at (with or without dates).
    pub scanned: usize,
    pub problems: Vec<String>,
}

const MAX_PROBLEMS: usize = 20;

fn problem(p: &mut Parsed, msg: String) {
    if p.problems.len() < MAX_PROBLEMS {
        p.problems.push(msg);
    }
}

fn valid(month: u32, day: u32) -> bool {
    const DAYS: [u32; 12] = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // February: leap day allowed
    (1..=12).contains(&month) && day >= 1 && day <= DAYS[month as usize - 1]
}

/// Year 1604 is what Apple writes when the year is not known.
fn year_or_none(year: i32, omit: bool) -> Option<i32> {
    (!omit && year >= 1000 && year != 1604).then_some(year)
}

/// Year-first dates: `19850412`, `1985-04-12`, `1985-04-12T00:00:00Z`, and without a
/// year `--0412` / `--04-12`.
pub fn parse_iso_date(text: &str, omit_year: bool) -> Option<DatePart> {
    let t = text.trim();
    let t = t.split(['T', 't', ' ']).next().unwrap_or(t);
    if !t.chars().all(|c| c.is_ascii_digit() || c == '-' || c == '/') {
        return None;
    }
    if let Some(rest) = t.strip_prefix("--") {
        let d: String = rest.chars().filter(char::is_ascii_digit).collect();
        if d.len() != 4 {
            return None;
        }
        let (m, day) = (d[0..2].parse().ok()?, d[2..4].parse().ok()?);
        return valid(m, day).then_some(DatePart { year: None, month: m, day });
    }
    let d: String = t.chars().filter(char::is_ascii_digit).collect();
    if d.len() != 8 {
        return None;
    }
    let (y, m, day): (i32, u32, u32) = (d[0..4].parse().ok()?, d[4..6].parse().ok()?, d[6..8].parse().ok()?);
    valid(m, day).then_some(DatePart { year: year_or_none(y, omit_year), month: m, day })
}

fn month_from_name(word: &str) -> Option<u32> {
    let w = word.to_ascii_lowercase();
    if w.len() < 3 {
        return None;
    }
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].iter().position(|m| w.starts_with(m)).map(|i| i as u32 + 1)
}

/// Dates typed by people in a spreadsheet. Day-first and month-first numbers look the
/// same (03/04/1990), so those are only accepted when one reading is impossible.
pub fn parse_loose_date(text: &str) -> std::result::Result<DatePart, String> {
    let t = text.trim();
    if let Some(d) = parse_iso_date(t, false) {
        return Ok(d);
    }
    let tokens: Vec<&str> = t.split(|c: char| !c.is_alphanumeric()).filter(|s| !s.is_empty()).collect();
    let bad = || format!("couldn't read the date “{t}” (use year-month-day, like 1990-04-03)");
    let num = |s: &str| s.parse::<u32>().ok();
    // "12 April 1990", "April 12, 1990", "12-Apr", "Apr 12"
    if let Some(mi) = tokens.iter().position(|w| month_from_name(w).is_some()) {
        let month = month_from_name(tokens[mi]).unwrap();
        let rest: Vec<u32> = tokens.iter().enumerate().filter(|(i, _)| *i != mi).filter_map(|(_, w)| num(w)).collect();
        let (day, year) = match rest.as_slice() {
            [d] => (*d, None),
            [a, b] => if *a > 31 { (*b, Some(*a)) } else { (*a, Some(*b)) },
            _ => return Err(bad()),
        };
        return if valid(month, day) { Ok(DatePart { year: year.and_then(|y| year_or_none(y as i32, false)), month, day }) } else { Err(bad()) };
    }
    if let [a, b, y] = tokens.iter().filter_map(|w| num(w)).collect::<Vec<_>>().as_slice() {
        if tokens.len() == 3 && tokens[2].len() == 4 {
            let (day, month) = if a > &12 { (*a, *b) } else if b > &12 { (*b, *a) } else if a == b { (*a, *b) } else { return Err(format!("“{t}” could be day/month or month/day (use year-month-day, like 1990-04-03)")) };
            return if valid(month, day) { Ok(DatePart { year: year_or_none(*y as i32, false), month, day }) } else { Err(bad()) };
        }
    }
    Err(bad())
}

// ----------------------------------------------------------------- vCard

fn qp_decode(s: &str, latin1: bool) -> String {
    let b = s.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'=' && i + 3 <= b.len() {
            if let Some(v) = s.get(i + 1..i + 3).and_then(|h| u8::from_str_radix(h, 16).ok()) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    if latin1 { out.iter().map(|&c| c as char).collect() } else { String::from_utf8_lossy(&out).into_owned() }
}

/// Unfolded lines, also joining the soft line breaks of old quoted-printable cards.
fn vcard_lines(text: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let mut pending: Option<String> = None;
    for line in ics::unfold(text) {
        let line = match pending.take() {
            Some(mut p) => {
                p.push_str(&line);
                p
            }
            None => line,
        };
        if line.ends_with('=') && line.to_ascii_uppercase().contains("QUOTED-PRINTABLE") {
            pending = Some(line[..line.len() - 1].to_string());
        } else {
            out.push(line);
        }
    }
    if let Some(p) = pending {
        out.push(p);
    }
    out
}

fn text_value(l: &ics::Line) -> String {
    let qp = l.param("ENCODING").is_some_and(|v| v.eq_ignore_ascii_case("QUOTED-PRINTABLE"));
    let v = if qp {
        qp_decode(&l.value, l.param("CHARSET").is_some_and(|c| c.to_ascii_lowercase().contains("8859") || c.eq_ignore_ascii_case("latin1")))
    } else {
        l.value.clone()
    };
    ics::unescape(&v).trim().to_string()
}

fn base(name: &str) -> &str {
    name.rsplit('.').next().unwrap_or(name)
}

fn group(name: &str) -> Option<&str> {
    name.rsplit_once('.').map(|(g, _)| g)
}

fn display_name(props: &[ics::Line]) -> String {
    if let Some(fnl) = props.iter().find(|l| base(&l.name) == "FN") {
        let n = text_value(fnl);
        if !n.is_empty() {
            return n;
        }
    }
    if let Some(n) = props.iter().find(|l| base(&l.name) == "N") {
        let v = text_value(n);
        let parts: Vec<&str> = v.split(';').map(str::trim).collect();
        let joined = [parts.get(3), parts.get(1), parts.get(2), parts.first(), parts.get(4)].iter().filter_map(|p| p.copied()).filter(|p| !p.is_empty()).collect::<Vec<_>>().join(" ");
        if !joined.is_empty() {
            return joined;
        }
    }
    props.iter().find(|l| base(&l.name) == "ORG").map(|l| text_value(l).replace(';', " ").trim().to_string()).unwrap_or_default()
}

fn date_of(l: &ics::Line) -> std::result::Result<DatePart, String> {
    let omit = l.params.iter().any(|(k, _)| k == "X-APPLE-OMIT-YEAR");
    parse_iso_date(&text_value(l), omit).ok_or_else(|| format!("couldn't read the date “{}”", l.value.trim()))
}

pub fn parse_vcards(text: &str) -> Parsed {
    let mut out = Parsed::default();
    let mut cur: Option<Vec<ics::Line>> = None;
    for raw in vcard_lines(text) {
        let Some(line) = ics::parse_line(&raw) else { continue };
        match (line.name.as_str(), line.value.trim().to_ascii_uppercase().as_str()) {
            ("BEGIN", "VCARD") => cur = Some(Vec::new()),
            ("END", "VCARD") => {
                if let Some(props) = cur.take() {
                    out.scanned += 1;
                    read_card(&props, &mut out);
                }
            }
            _ => {
                if let Some(c) = cur.as_mut() {
                    c.push(line);
                }
            }
        }
    }
    out
}

fn read_card(props: &[ics::Line], out: &mut Parsed) {
    let mut birthday = None;
    let mut anniversary = None;
    let name = display_name(props);
    let who = if name.is_empty() { "a contact with no name".to_string() } else { name.clone() };
    let note = |res: std::result::Result<DatePart, String>, slot: &mut Option<DatePart>, out: &mut Parsed| match res {
        Ok(d) => *slot = Some(d),
        Err(e) => problem(out, format!("{who}: {e}")),
    };
    for l in props {
        match base(&l.name) {
            "BDAY" if !l.value.trim().is_empty() => note(date_of(l), &mut birthday, out),
            "ANNIVERSARY" | "X-ANNIVERSARY" if !l.value.trim().is_empty() => note(date_of(l), &mut anniversary, out),
            // Apple: item1.X-ABDATE:2010-06-05 with item1.X-ABLabel:_$!<Anniversary>!$_
            "X-ABDATE" if !l.value.trim().is_empty() => {
                let g = group(&l.name);
                let is_anniversary = props.iter().any(|o| base(&o.name) == "X-ABLABEL" && group(&o.name) == g && g.is_some() && o.value.to_ascii_lowercase().contains("anniversary"));
                if is_anniversary {
                    note(date_of(l), &mut anniversary, out);
                }
            }
            _ => {}
        }
    }
    if birthday.is_none() && anniversary.is_none() {
        return;
    }
    if name.is_empty() {
        problem(out, "A contact has a date but no name, so it was skipped.".into());
        return;
    }
    let uid = props.iter().find(|l| base(&l.name) == "UID").map(|l| l.value.trim().trim_start_matches("urn:uuid:").to_string()).unwrap_or_default();
    out.contacts.push(Contact { uid, name, birthday, anniversary });
}

// ----------------------------------------------------------------- CSV

fn csv_rows(text: &str, delim: char) -> Vec<Vec<String>> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
    let mut rows: Vec<Vec<String>> = Vec::new();
    let mut row: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut quoted = false;
    let mut chars = text.chars().peekable();
    while let Some(c) = chars.next() {
        match c {
            '"' if quoted && chars.peek() == Some(&'"') => {
                cur.push('"');
                chars.next();
            }
            '"' => quoted = !quoted,
            c if c == delim && !quoted => row.push(std::mem::take(&mut cur)),
            '\r' if !quoted => {}
            '\n' if !quoted => {
                row.push(std::mem::take(&mut cur));
                rows.push(std::mem::take(&mut row));
            }
            c => cur.push(c),
        }
    }
    if !cur.is_empty() || !row.is_empty() {
        row.push(cur);
        rows.push(row);
    }
    rows.retain(|r| r.iter().any(|c| !c.trim().is_empty()));
    rows
}

fn norm(h: &str) -> String {
    h.chars().filter(|c| c.is_alphanumeric()).collect::<String>().to_lowercase()
}

pub fn parse_csv(text: &str) -> Result<Parsed> {
    let first = text.lines().next().unwrap_or("");
    let delim = [',', ';', '\t'].into_iter().max_by_key(|d| first.matches(*d).count()).unwrap_or(',');
    let rows = csv_rows(text, delim);
    let Some(head) = rows.first() else { return Err(Error::invalid("This file is empty.")) };
    let heads: Vec<String> = head.iter().map(|h| norm(h)).collect();
    let find = |names: &[&str]| heads.iter().position(|h| names.contains(&h.as_str()));
    let full = find(&["name", "fullname", "displayname", "contactname", "person"]);
    let first_name = find(&["firstname", "givenname", "first"]);
    let last_name = find(&["lastname", "familyname", "surname", "last"]);
    let bday = find(&["birthday", "birthdate", "dateofbirth", "dob", "bday", "birth"]);
    let anniv = find(&["anniversary", "weddinganniversary", "anniversarydate"]);
    if (full.is_none() && first_name.is_none()) || (bday.is_none() && anniv.is_none()) {
        return Err(Error::invalid("This list needs a column for the name and a column called Birthday or Anniversary. Add a first row with those headings and try again."));
    }
    let cell = |row: &Vec<String>, i: Option<usize>| i.and_then(|i| row.get(i)).map(|c| c.trim().to_string()).unwrap_or_default();
    let mut out = Parsed::default();
    for row in rows.iter().skip(1) {
        out.scanned += 1;
        let name = if full.is_some() && !cell(row, full).is_empty() { cell(row, full) } else { format!("{} {}", cell(row, first_name), cell(row, last_name)).trim().to_string() };
        let (b, a) = (cell(row, bday), cell(row, anniv));
        if b.is_empty() && a.is_empty() {
            continue;
        }
        if name.is_empty() {
            problem(&mut out, "A row has a date but no name, so it was skipped.".into());
            continue;
        }
        let mut c = Contact { name: name.clone(), ..Default::default() };
        for (text, slot) in [(b, &mut c.birthday), (a, &mut c.anniversary)] {
            if text.is_empty() {
                continue;
            }
            match parse_loose_date(&text) {
                Ok(d) => *slot = Some(d),
                Err(e) => problem(&mut out, format!("{name}: {e}")),
            }
        }
        if c.birthday.is_some() || c.anniversary.is_some() {
            out.contacts.push(c);
        }
    }
    Ok(out)
}

// ----------------------------------------------------------------- events

fn fnv(s: &str) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in s.trim().to_lowercase().bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

fn clean_id(s: &str) -> String {
    s.chars().filter(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.' | '@')).collect()
}

fn event_for(c: &Contact, kind: &str, d: DatePart, alarms: &[i32]) -> Event {
    let id = {
        let id = clean_id(&c.uid);
        if id.is_empty() { format!("{:016x}", fnv(&c.name)) } else { id }
    };
    let leap_day = d.month == 2 && d.day == 29;
    let year = d.year.unwrap_or(1904); // a leap year, so 29 February works
    let mut alarms = alarms.to_vec();
    alarms.sort_unstable_by(|a, b| b.cmp(a));
    alarms.dedup();
    Event {
        uid: format!("people-{id}-{kind}"),
        title: format!("{}'s {kind}", c.name),
        all_day: true,
        start: format!("{year:04}-{:02}-{:02}", d.month, d.day),
        // Born on 29 February: celebrate on the last day of February in other years.
        repeat: Some(if leap_day { "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1".into() } else { "FREQ=YEARLY".into() }),
        kind: kind.into(),
        no_year: d.year.is_none(),
        alarms,
        ..Default::default()
    }
}

/// The yearly events for these contacts. A second contact with the same name replaces
/// the first (and is mentioned in `problems`).
pub fn events_for(contacts: &[Contact], alarms: &[i32], problems: &mut Vec<String>) -> Vec<Event> {
    let mut out: Vec<Event> = Vec::new();
    for c in contacts {
        for (kind, d) in [("birthday", c.birthday), ("anniversary", c.anniversary)] {
            let Some(d) = d else { continue };
            let e = event_for(c, kind, d, alarms);
            match out.iter().position(|o| o.uid == e.uid) {
                Some(i) => {
                    if problems.len() < MAX_PROBLEMS {
                        problems.push(format!("{} appears twice; the last {kind} was used.", c.name));
                    }
                    out[i] = e;
                }
                None => out.push(e),
            }
        }
    }
    out
}

/// Import a contact list into the calendar as an update.
/// `alarms` are the reminders for *new* events; existing ones keep their own.
pub fn import(cal: &mut Calendar, text: &str, csv: bool, alarms: &[i32], member: Option<&str>, now: i64) -> Result<ImportReport> {
    let parsed = if csv { parse_csv(text)? } else { parse_vcards(text) };
    if !csv && parsed.scanned == 0 {
        return Err(Error::invalid("This is not a contacts file (.vcf). Export your contacts again and try once more."));
    }
    let mut problems = parsed.problems.clone();
    let mut ignored = problems.len();
    let fresh = events_for(&parsed.contacts, alarms, &mut problems);
    ignored += problems.len().saturating_sub(ignored);

    // Existing birthdays keep what you added; only the name and date follow the contact.
    let events: Vec<Event> = fresh
        .into_iter()
        .map(|e| match cal.events.iter().find(|c| c.key() == e.key()) {
            Some(cur) => {
                let mut m = Event { title: e.title, start: e.start, repeat: e.repeat, no_year: e.no_year, kind: e.kind, ..cur.clone() };
                if !m.same_content(cur) {
                    m.modified = now.max(cur.modified + 1);
                }
                m
            }
            None => e,
        })
        .collect();

    let mut report = ImportReport { in_file: events.len(), scanned: parsed.scanned, ignored, problems, ..Default::default() };
    merge_events(cal, events, member, now, &mut report);
    Ok(report)
}
