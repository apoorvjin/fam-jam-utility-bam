//! The family calendar.
//!
//! Import and export never duplicate and never blindly overwrite: both are *updates*.
//! Events are matched by their calendar id (UID, plus the date for a changed instance
//! of a repeating event). For each match the most recently edited version wins, events
//! deleted here stay deleted, and everything else is added or kept.

pub mod contacts;
pub mod ics;
pub mod time;

use std::collections::{HashMap, HashSet};

use serde::{Deserialize, Serialize};

use crate::Result;
use time::Zone;

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Event {
    pub uid: String,
    /// For a changed single instance of a repeating event: which instance it replaces.
    pub recurrence_id: Option<String>,
    pub title: String,
    pub all_day: bool,
    /// "2026-12-06" (all day) or "2026-12-06T09:30", local time.
    pub start: String,
    /// All day: the last day (inclusive). Timed: the end time.
    pub end: Option<String>,
    pub location: String,
    pub notes: String,
    /// Family member's name.
    pub member: Option<String>,
    /// iCalendar repeat rule, e.g. "FREQ=YEARLY".
    pub repeat: Option<String>,
    /// Instances of a repeating event that were removed.
    pub skip: Vec<String>,
    pub cancelled: bool,
    /// Reminders, as minutes before the start. Negative = after the start (for an
    /// all-day event, -540 is 9 am on the day). Newest-first, no repeats.
    pub alarms: Vec<i32>,
    /// "birthday", "anniversary", "bill", "holiday" or empty.
    pub kind: String,
    /// A birthday or anniversary whose year is not known.
    pub no_year: bool,
    /// Which source keeps this event up to date (a subscribed calendar, a holiday
    /// pack, the bills list). Empty = yours. Events from a source are read-only.
    pub source: String,
    /// Other iCalendar lines (attendees, unusual alarms…) kept exactly as they were.
    pub extra: Vec<String>,
    /// Milliseconds since 1970 (UTC). 0 = unknown.
    pub created: i64,
    pub modified: i64,
}

impl Event {
    pub fn key(&self) -> String {
        match &self.recurrence_id {
            Some(r) => format!("{}#{}", self.uid, r),
            None => self.uid.clone(),
        }
    }

    /// Same event content, ignoring when it was created or edited.
    pub fn same_content(&self, o: &Event) -> bool {
        let strip = |e: &Event| Event { created: 0, modified: 0, ..e.clone() };
        strip(self) == strip(o)
    }

    /// Same as above, also ignoring which source it came from (files don't record that).
    pub fn same_as_file(&self, o: &Event) -> bool {
        let strip = |e: &Event| Event { created: 0, modified: 0, source: String::new(), ..e.clone() };
        strip(self) == strip(o)
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Tombstone {
    pub key: String,
    pub at: i64,
}

/// Something that keeps a group of read-only events up to date: a calendar you
/// subscribe to by link, a country's holidays, or your bills.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Source {
    pub id: String,
    /// "url", "holidays" or "bills".
    pub kind: String,
    pub name: String,
    pub url: Option<String>,
    /// Family member the events belong to.
    pub member: Option<String>,
    /// Reminders applied to every event from this source (not used for bills).
    pub alarms: Vec<i32>,
    pub last_sync: i64,
    pub last_error: Option<String>,
    pub etag: Option<String>,
    pub last_modified: Option<String>,
    pub count: usize,
    /// Settings only the app screen cares about (e.g. which country's holidays).
    pub config: serde_json::Value,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Calendar {
    pub events: Vec<Event>,
    /// Events deleted here, so imports and exports keep them deleted.
    pub deleted: Vec<Tombstone>,
    pub sources: Vec<Source>,
}

pub fn new_uid() -> String {
    let mut b = [0u8; 12];
    let _ = getrandom::fill(&mut b);
    format!("{}@famjam", b.iter().map(|x| format!("{x:02x}")).collect::<String>())
}

impl Calendar {
    fn index(&self, key: &str) -> Option<usize> {
        self.events.iter().position(|e| e.key() == key)
    }

    fn tombstone(&self, key: &str) -> Option<&Tombstone> {
        self.deleted.iter().find(|t| t.key == key)
    }

    /// Add or change an event edited in the app.
    pub fn save(&mut self, mut e: Event, now: i64) -> Event {
        if e.uid.trim().is_empty() {
            e.uid = new_uid();
        }
        e.modified = now;
        let key = e.key();
        self.deleted.retain(|t| t.key != key);
        match self.index(&key) {
            Some(i) => {
                e.created = self.events[i].created;
                self.events[i] = e.clone();
            }
            None => {
                e.created = now;
                self.events.push(e.clone());
            }
        }
        e
    }

    /// Delete an event (for a repeating event: every instance and its changed instances).
    pub fn delete(&mut self, key: &str, now: i64) -> bool {
        let Some(i) = self.index(key) else { return false };
        let e = self.events.remove(i);
        let mut gone = vec![key.to_string()];
        if e.recurrence_id.is_none() {
            let uid = e.uid.clone();
            self.events.retain(|o| {
                let child = o.uid == uid && o.recurrence_id.is_some();
                if child {
                    gone.push(o.key());
                }
                !child
            });
        }
        self.deleted.retain(|t| !gone.contains(&t.key));
        self.deleted.extend(gone.into_iter().map(|key| Tombstone { key, at: now }));
        true
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportReport {
    pub added: usize,
    pub updated: usize,
    pub unchanged: usize,
    /// Your copy was edited more recently than the file's, so it was kept.
    pub kept_yours: usize,
    /// You deleted these here; the file's copy is not newer, so they stay deleted.
    pub still_deleted: usize,
    pub in_file: usize,
    pub calendar_name: Option<String>,
    /// Contacts or rows looked at (contact lists only).
    pub scanned: usize,
    /// Contacts or rows that could not be read.
    pub ignored: usize,
    /// Plain-words reasons for the first few of those.
    pub problems: Vec<String>,
}

/// Merge events from a calendar file into the family calendar.
/// `member`: family member for new events that don't name one.
pub fn import(cal: &mut Calendar, text: &str, member: Option<&str>, zone: &Zone, now: i64) -> Result<ImportReport> {
    let doc = ics::parse(text, zone)?;
    let mut report = ImportReport {
        calendar_name: doc.header.iter().filter_map(|l| ics::parse_line(l)).find(|l| l.name == "X-WR-CALNAME").map(|l| ics::unescape(&l.value)),
        ..Default::default()
    };

    report.in_file = doc.events().map(Event::key).collect::<HashSet<_>>().len();
    merge_events(cal, doc.events().cloned().collect(), member, now, &mut report);
    Ok(report)
}

/// Merge events into the calendar as an update: matched by id, the newer edit wins,
/// deleted events stay deleted. Used by .ics files and by contact lists.
pub fn merge_events(cal: &mut Calendar, events: Vec<Event>, member: Option<&str>, now: i64, report: &mut ImportReport) {
    // If the same event appears twice, keep its newest copy.
    let mut incoming: Vec<Event> = Vec::new();
    let mut seen: HashMap<String, usize> = HashMap::new();
    for e in events {
        match seen.get(&e.key()) {
            Some(&i) if incoming[i].modified > e.modified => {}
            Some(&i) => incoming[i] = e,
            None => {
                seen.insert(e.key(), incoming.len());
                incoming.push(e);
            }
        }
    }

    for mut inc in incoming {
        let key = inc.key();
        if let Some(t) = cal.tombstone(&key) {
            if inc.modified <= t.at {
                report.still_deleted += 1;
                continue;
            }
            // Changed somewhere else after you deleted it: bring it back.
            cal.deleted.retain(|t| t.key != key);
        }
        match cal.index(&key) {
            None => {
                inc.member = inc.member.or(member.map(str::to_string));
                if inc.modified == 0 {
                    inc.modified = now;
                }
                if inc.created == 0 {
                    inc.created = inc.modified;
                }
                cal.events.push(inc);
                report.added += 1;
            }
            Some(i) => {
                let cur = &cal.events[i];
                inc.member = inc.member.or_else(|| cur.member.clone());
                if !cur.source.is_empty() {
                    // Kept up to date by its source; a file never replaces it.
                    if inc.same_as_file(cur) { report.unchanged += 1 } else { report.kept_yours += 1 }
                } else if inc.same_content(cur) {
                    report.unchanged += 1;
                } else if inc.modified == 0 || inc.modified > cur.modified {
                    inc.created = if cur.created > 0 { cur.created } else { inc.created };
                    if inc.modified == 0 {
                        inc.modified = now;
                    }
                    cal.events[i] = inc;
                    report.updated += 1;
                } else {
                    report.kept_yours += 1;
                }
            }
        }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncReport {
    pub added: usize,
    pub updated: usize,
    pub unchanged: usize,
    /// Events that are no longer in the source.
    pub removed: usize,
}

/// Events of a source are stored under `<source id>|<their own id>` so they can never
/// clash with your own events.
pub fn source_uid(source_id: &str, uid: &str) -> String {
    let prefix = format!("{source_id}|");
    if uid.starts_with(&prefix) { uid.to_string() } else { format!("{prefix}{uid}") }
}

impl Calendar {
    /// Add the source, or update its settings.
    pub fn upsert_source(&mut self, s: Source) {
        match self.sources.iter().position(|o| o.id == s.id) {
            Some(i) => self.sources[i] = s,
            None => self.sources.push(s),
        }
    }

    /// Is this event one a source keeps up to date (so it can't be edited here)?
    pub fn is_read_only(&self, key: &str) -> bool {
        self.index(key).is_some_and(|i| !self.events[i].source.is_empty())
    }

    /// Forget a source and every event it provided.
    pub fn remove_source(&mut self, id: &str, now: i64) -> usize {
        self.sources.retain(|s| s.id != id);
        let (gone, kept): (Vec<Event>, Vec<Event>) = std::mem::take(&mut self.events).into_iter().partition(|e| e.source == id);
        self.events = kept;
        let n = gone.len();
        self.deleted.retain(|t| !gone.iter().any(|e| e.key() == t.key));
        self.deleted.extend(gone.iter().map(|e| Tombstone { key: e.key(), at: now }));
        self.prune_tombstones();
        n
    }

    /// Source tombstones only matter until the next export; keep the list bounded.
    fn prune_tombstones(&mut self) {
        const MAX: usize = 5000;
        if self.deleted.len() > MAX {
            let mut own: Vec<Tombstone> = self.deleted.iter().filter(|t| !t.key.contains('|')).cloned().collect();
            let mut from_sources: Vec<Tombstone> = self.deleted.iter().filter(|t| t.key.contains('|')).cloned().collect();
            from_sources.sort_by_key(|t| std::cmp::Reverse(t.at));
            from_sources.truncate(MAX.saturating_sub(own.len()).max(500));
            own.extend(from_sources);
            self.deleted = own;
        }
    }
}

/// Make the events of one source exactly match `incoming`: add new ones, update
/// changed ones, remove the ones that are gone. Running it twice changes nothing.
pub fn sync_source(cal: &mut Calendar, source: &Source, incoming: Vec<Event>, now: i64) -> SyncReport {
    let mut report = SyncReport::default();
    let mut wanted: HashMap<String, Event> = HashMap::new();
    let mut order: Vec<String> = Vec::new();
    for mut e in incoming {
        e.uid = source_uid(&source.id, &e.uid);
        e.source = source.id.clone();
        if e.member.is_none() {
            e.member = source.member.clone();
        }
        // A subscription's reminder ("15 minutes before") only makes sense for events with a time of day.
        if source.kind == "holidays" || (source.kind == "url" && !e.all_day) {
            e.alarms = source.alarms.clone();
        } else if source.kind == "url" {
            e.alarms.clear();
        }
        e.alarms.sort_unstable_by(|a, b| b.cmp(a));
        e.alarms.dedup();
        let key = e.key();
        if !wanted.contains_key(&key) {
            order.push(key.clone());
        }
        wanted.insert(key, e);
    }

    // Remove what is gone.
    let mut gone: Vec<String> = Vec::new();
    cal.events.retain(|e| {
        let drop = e.source == source.id && !wanted.contains_key(&e.key());
        if drop {
            gone.push(e.key());
        }
        !drop
    });
    report.removed = gone.len();
    cal.deleted.retain(|t| !gone.contains(&t.key));
    cal.deleted.extend(gone.into_iter().map(|key| Tombstone { key, at: now }));

    for key in order {
        let mut e = wanted.remove(&key).unwrap();
        match cal.index(&key) {
            Some(i) if cal.events[i].source == source.id => {
                if cal.events[i].same_content(&e) {
                    report.unchanged += 1;
                } else {
                    e.created = if cal.events[i].created > 0 { cal.events[i].created } else { now };
                    e.modified = now;
                    cal.events[i] = e;
                    report.updated += 1;
                }
            }
            Some(_) => {} // never touch an event that is not from this source
            None => {
                cal.deleted.retain(|t| t.key != key);
                e.created = now;
                e.modified = now;
                cal.events.push(e);
                report.added += 1;
            }
        }
    }
    let mut s = source.clone();
    s.count = cal.events.iter().filter(|e| e.source == source.id).count();
    cal.upsert_source(s);
    cal.prune_tombstones();
    report
}

#[derive(Clone, Debug, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportReport {
    pub added: usize,
    pub updated: usize,
    pub unchanged: usize,
    /// Deleted here, so removed from the file.
    pub removed: usize,
    /// Events only in the file (added by another app): left in place.
    pub kept_in_file: usize,
    /// The file's copy was edited more recently: left in place (import to get it).
    pub newer_in_file: usize,
    /// Events in the file afterwards.
    pub total: usize,
}

/// Bring a calendar file up to date with your own events.
pub fn export(cal: &Calendar, existing: Option<&str>, member: Option<&str>, name: &str, zone: &Zone, now: i64) -> Result<(String, ExportReport)> {
    export_with(cal, existing, member, &[], name, zone, now)
}

/// Bring a calendar file up to date with the family calendar.
/// `existing`: the file's current text, if it exists. `member`: only this person's events.
/// `sources`: ids of sources (bills, holidays, subscribed calendars) to include besides your own events.
pub fn export_with(cal: &Calendar, existing: Option<&str>, member: Option<&str>, sources: &[String], name: &str, zone: &Zone, now: i64) -> Result<(String, ExportReport)> {
    let mine: Vec<&Event> = cal
        .events
        .iter()
        .filter(|e| (e.source.is_empty() || sources.contains(&e.source)) && member.is_none_or(|m| e.member.as_deref() == Some(m)))
        .collect();
    let by_key: HashMap<String, &Event> = mine.iter().map(|e| (e.key(), *e)).collect();
    let all_keys: HashSet<String> = cal.events.iter().map(Event::key).collect();
    let mut report = ExportReport::default();
    let mut written: HashSet<String> = HashSet::new();
    let mut blocks: Vec<Vec<String>> = Vec::new();

    let header = match existing.filter(|t| !t.trim().is_empty()) {
        Some(text) => {
            let doc = ics::parse(text, zone)?;
            for item in doc.items {
                match item {
                    ics::Item::Other(raw) => blocks.push(raw),
                    ics::Item::Event { raw, event: f } => {
                        let key = f.key();
                        if !written.insert(key.clone()) {
                            continue; // drop duplicates already in the file
                        }
                        if let Some(app) = by_key.get(&key) {
                            if app.same_as_file(&f) {
                                report.unchanged += 1;
                                blocks.push(raw);
                            } else if f.modified > 0 && f.modified > app.modified {
                                report.newer_in_file += 1;
                                blocks.push(raw);
                            } else {
                                report.updated += 1;
                                blocks.push(ics::event_lines(app, zone, now));
                            }
                        } else if all_keys.contains(&key) {
                            report.kept_in_file += 1; // someone else's event, outside this export
                            blocks.push(raw);
                        } else if cal.tombstone(&key).is_some_and(|t| t.at >= f.modified) {
                            report.removed += 1;
                        } else {
                            report.kept_in_file += 1;
                            blocks.push(raw);
                        }
                    }
                }
            }
            if doc.header.is_empty() { ics::default_header(name) } else { doc.header }
        }
        None => ics::default_header(name),
    };

    for e in mine {
        if written.insert(e.key()) {
            report.added += 1;
            blocks.push(ics::event_lines(e, zone, now));
        }
    }
    report.total = report.added + report.updated + report.unchanged + report.kept_in_file + report.newer_in_file;
    Ok((ics::render(&header, &blocks), report))
}

#[cfg(test)]
mod tests;
