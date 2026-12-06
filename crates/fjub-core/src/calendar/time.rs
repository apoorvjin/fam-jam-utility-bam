//! Dates and times. Inside the app every event time is *local wall-clock time* in a
//! simple text form, "2026-12-06" (all day) or "2026-12-06T09:30" (timed). Calendar files
//! use UTC, named time zones or floating times; these helpers convert between the two.

use chrono::{DateTime, Local, NaiveDate, NaiveDateTime, Offset, TimeZone, Timelike, Utc};
use chrono_tz::Tz;

/// The time zone the family's calendar is shown in.
#[derive(Clone, Copy, Debug)]
pub struct Zone(Option<Tz>);

impl Zone {
    /// This computer's time zone.
    pub fn system() -> Self {
        Zone(iana_time_zone::get_timezone().ok().and_then(|n| n.parse::<Tz>().ok()))
    }
    pub fn named(tz: Tz) -> Self {
        Zone(Some(tz))
    }
    pub fn tz(&self) -> Option<Tz> {
        self.0
    }

    /// Local wall-clock time → instant. In a "spring forward" gap the time is moved forward.
    pub fn to_utc(&self, local: NaiveDateTime) -> DateTime<Utc> {
        fn pick<T: TimeZone>(tz: &T, local: NaiveDateTime) -> DateTime<Utc> {
            let mut t = local;
            for _ in 0..4 {
                if let Some(d) = tz.from_local_datetime(&t).earliest() {
                    return d.with_timezone(&Utc);
                }
                t += chrono::Duration::minutes(30);
            }
            Utc.from_utc_datetime(&local)
        }
        match self.0 {
            Some(tz) => pick(&tz, local),
            None => pick(&Local, local),
        }
    }

    pub fn from_utc(&self, t: DateTime<Utc>) -> NaiveDateTime {
        match self.0 {
            Some(tz) => t.with_timezone(&tz).naive_local(),
            None => t.with_timezone(&Local).naive_local(),
        }
    }
}

pub fn now_ms() -> i64 {
    Utc::now().timestamp_millis()
}

pub fn ms_to_stamp(ms: i64) -> String {
    Utc.timestamp_millis_opt(ms).single().unwrap_or_else(Utc::now).format("%Y%m%dT%H%M%SZ").to_string()
}

/// "20261206T101500Z" → milliseconds.
pub fn stamp_to_ms(s: &str) -> Option<i64> {
    let s = s.trim();
    let naive = NaiveDateTime::parse_from_str(s.trim_end_matches('Z'), "%Y%m%dT%H%M%S").ok()?;
    Some(Utc.from_utc_datetime(&naive).timestamp_millis())
}

/// A value in the app's text form.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum When {
    Day(NaiveDate),
    At(NaiveDateTime),
}

impl When {
    pub fn parse(s: &str) -> Option<When> {
        let s = s.trim();
        if s.len() == 10 {
            return NaiveDate::parse_from_str(s, "%Y-%m-%d").ok().map(When::Day);
        }
        NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M")
            .or_else(|_| NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M:%S"))
            .ok()
            .map(When::At)
    }
    pub fn text(&self) -> String {
        match self {
            When::Day(d) => d.format("%Y-%m-%d").to_string(),
            When::At(t) => t.format("%Y-%m-%dT%H:%M").to_string(),
        }
    }
    pub fn date(&self) -> NaiveDate {
        match self {
            When::Day(d) => *d,
            When::At(t) => t.date(),
        }
    }
}

/// How to read a TZID that is not a known zone name: a fixed offset taken from the
/// file's own VTIMEZONE (in seconds east of UTC).
pub type FallbackOffsets = std::collections::HashMap<String, i32>;

/// Read an iCalendar date or date-time into local text form.
/// `tzid` is the TZID parameter, if any. Floating times are taken as already local.
pub fn read_ics_time(value: &str, is_date: bool, tzid: Option<&str>, zone: &Zone, fallback: &FallbackOffsets) -> Option<When> {
    let v = value.trim();
    if is_date || (v.len() == 8 && v.chars().all(|c| c.is_ascii_digit())) {
        return NaiveDate::parse_from_str(&v[..8.min(v.len())], "%Y%m%d").ok().map(When::Day);
    }
    let utc_mark = v.ends_with('Z') || v.ends_with('z');
    let body = v.trim_end_matches(['Z', 'z']);
    let naive = NaiveDateTime::parse_from_str(body, "%Y%m%dT%H%M%S")
        .or_else(|_| NaiveDateTime::parse_from_str(body, "%Y%m%dT%H%M"))
        .ok()?;
    let instant: Option<DateTime<Utc>> = if utc_mark {
        Some(Utc.from_utc_datetime(&naive))
    } else if let Some(id) = tzid {
        let id = id.trim_matches('"');
        if let Some(tz) = resolve_tzid(id) {
            Zone::named(tz).to_utc(naive).into()
        } else {
            fallback.get(id).map(|secs| Utc.from_utc_datetime(&(naive - chrono::Duration::seconds(*secs as i64))))
        }
    } else {
        None // floating: same wall-clock time everywhere
    };
    let local = match instant {
        Some(t) => zone.from_utc(t),
        None => naive,
    };
    Some(When::At(local.with_second(0).and_then(|t| t.with_nanosecond(0)).unwrap_or(local)))
}

/// Accept IANA names, including ones wrapped like "/mozilla.org/20050126_1/America/New_York",
/// plus the most common Windows/Outlook names.
fn resolve_tzid(id: &str) -> Option<Tz> {
    if let Ok(tz) = id.parse::<Tz>() {
        return Some(tz);
    }
    // Trailing "Area/City" of a prefixed id.
    let parts: Vec<&str> = id.split('/').filter(|p| !p.is_empty()).collect();
    for n in (1..=parts.len().min(3)).rev() {
        if let Ok(tz) = parts[parts.len() - n..].join("/").parse::<Tz>() {
            return Some(tz);
        }
    }
    let windows = [
        ("India Standard Time", "Asia/Kolkata"),
        ("Pacific Standard Time", "America/Los_Angeles"),
        ("Mountain Standard Time", "America/Denver"),
        ("Central Standard Time", "America/Chicago"),
        ("Eastern Standard Time", "America/New_York"),
        ("GMT Standard Time", "Europe/London"),
        ("W. Europe Standard Time", "Europe/Berlin"),
        ("Romance Standard Time", "Europe/Paris"),
        ("Central Europe Standard Time", "Europe/Budapest"),
        ("AUS Eastern Standard Time", "Australia/Sydney"),
        ("Singapore Standard Time", "Asia/Singapore"),
        ("Arabian Standard Time", "Asia/Dubai"),
        ("China Standard Time", "Asia/Shanghai"),
        ("Tokyo Standard Time", "Asia/Tokyo"),
        ("UTC", "UTC"),
    ];
    windows.iter().find(|(w, _)| w.eq_ignore_ascii_case(id)).and_then(|(_, i)| i.parse().ok())
}

/// Parse "+0530" / "-0800" (VTIMEZONE TZOFFSETTO) into seconds.
pub fn parse_offset(s: &str) -> Option<i32> {
    let s = s.trim();
    let (sign, rest) = match s.chars().next()? {
        '+' => (1, &s[1..]),
        '-' => (-1, &s[1..]),
        _ => (1, s),
    };
    if rest.len() < 4 {
        return None;
    }
    let h: i32 = rest[0..2].parse().ok()?;
    let m: i32 = rest[2..4].parse().ok()?;
    let sec: i32 = if rest.len() >= 6 { rest[4..6].parse().ok()? } else { 0 };
    Some(sign * (h * 3600 + m * 60 + sec))
}

/// iCalendar DURATION ("P1D", "PT1H30M", "P1W") → chrono duration.
pub fn parse_duration(s: &str) -> Option<chrono::Duration> {
    let s = s.trim();
    let (neg, s) = if let Some(r) = s.strip_prefix('-') { (true, r) } else { (false, s.strip_prefix('+').unwrap_or(s)) };
    let s = s.strip_prefix('P')?;
    let mut total = 0i64;
    let mut num = String::new();
    let mut in_time = false;
    for c in s.chars() {
        match c {
            'T' => in_time = true,
            '0'..='9' => num.push(c),
            _ => {
                let n: i64 = num.parse().ok()?;
                num.clear();
                total += match (c, in_time) {
                    ('W', _) => n * 7 * 86400,
                    ('D', _) => n * 86400,
                    ('H', true) => n * 3600,
                    ('M', true) => n * 60,
                    ('S', true) => n,
                    _ => return None,
                };
            }
        }
    }
    Some(chrono::Duration::seconds(if neg { -total } else { total }))
}

/// Write a local time for a calendar file.
/// All-day → `;VALUE=DATE:20261206`. Timed → UTC (`…Z`), or `;TZID=<zone>:…` when
/// `keep_zone` is set (repeating events, so they stay at the same local time across DST).
pub fn write_ics_time(when: When, zone: &Zone, keep_zone: bool) -> String {
    match when {
        When::Day(d) => format!(";VALUE=DATE:{}", d.format("%Y%m%d")),
        When::At(t) => match (keep_zone, zone.tz()) {
            (true, Some(tz)) => format!(";TZID={}:{}", tz.name(), t.format("%Y%m%dT%H%M%S")),
            _ => format!(":{}", zone.to_utc(t).format("%Y%m%dT%H%M%SZ")),
        },
    }
}

/// UTC offset of `zone` at a moment, for tests and display.
pub fn offset_seconds(zone: &Zone, at: NaiveDateTime) -> i32 {
    match zone.tz() {
        Some(tz) => tz.offset_from_utc_datetime(&at).fix().local_minus_utc(),
        None => Local.offset_from_utc_datetime(&at).fix().local_minus_utc(),
    }
}
