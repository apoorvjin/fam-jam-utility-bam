//! Downloading a calendar you subscribe to by link. This is the only place the app
//! uses the internet, and only when you add or refresh a subscription.

use std::time::Duration;

/// Calendars are small; refuse anything bigger than this.
const MAX_BYTES: u64 = 20 * 1024 * 1024;

#[derive(Debug, PartialEq)]
pub enum Fetched {
    /// The server says nothing changed since we last asked.
    NotModified,
    Body { text: String, etag: Option<String>, last_modified: Option<String> },
}

/// The addresses to try, in order. `webcal://` is how calendar apps write "https://".
pub fn candidates(input: &str) -> Result<Vec<String>, String> {
    let t = input.trim();
    let lower = t.to_ascii_lowercase();
    let rest = |n: usize| &t[n..];
    let list = if lower.starts_with("webcals://") {
        vec![format!("https://{}", rest(10))]
    } else if lower.starts_with("webcal://") {
        vec![format!("https://{}", rest(9)), format!("http://{}", rest(9))]
    } else if lower.starts_with("https://") || lower.starts_with("http://") {
        vec![t.to_string()]
    } else if t.is_empty() {
        return Err("Paste the calendar's link first.".into());
    } else if t.contains("://") {
        return Err("Only web links (starting with https:// or webcal://) can be subscribed to.".into());
    } else {
        vec![format!("https://{t}")]
    };
    if list.iter().any(|u| u.chars().any(|c| c.is_whitespace() || c.is_control())) {
        return Err("That link has spaces or odd characters in it. Copy it again from your calendar's settings.".into());
    }
    Ok(list)
}

fn friendly(e: &ureq::Error) -> String {
    use ureq::Error::*;
    match e {
        HostNotFound => "Couldn't find that website. Check the link and your internet connection.".into(),
        Timeout(_) => "The calendar's website took too long to answer. Try again in a little while.".into(),
        ConnectionFailed | Io(_) => "Couldn't connect. Check your internet connection and the link.".into(),
        BadUri(_) | Http(_) => "That doesn't look like a valid link.".into(),
        Tls(_) | Pem(_) | Rustls(_) | InvalidProxyUrl | ConnectProxyFailed(_) => format!("A secure connection could not be made ({e})."),
        TooManyRedirects | RedirectFailed => "The link keeps redirecting and never reaches a calendar.".into(),
        BodyExceedsLimit(_) => "That file is far too big to be a calendar.".into(),
        other => format!("Couldn't download the calendar ({other})."),
    }
}

fn agent() -> ureq::Agent {
    ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(25)))
        .max_redirects(5)
        .http_status_as_error(false)
        .user_agent("FamJamUtilityBam/1.0")
        .build()
        .into()
}

fn get(url: &str, etag: Option<&str>, last_modified: Option<&str>) -> Result<Fetched, String> {
    let mut req = agent().get(url).header("Accept", "text/calendar, text/plain;q=0.8, */*;q=0.5");
    if let Some(e) = etag {
        req = req.header("If-None-Match", e);
    }
    if let Some(m) = last_modified {
        req = req.header("If-Modified-Since", m);
    }
    let mut resp = req.call().map_err(|e| friendly(&e))?;
    let status = resp.status().as_u16();
    match status {
        304 => return Ok(Fetched::NotModified),
        200..=299 => {}
        401 | 403 => return Err("That calendar is private. Use the secret address your calendar app gives for sharing (for Google Calendar: “Secret address in iCal format”).".into()),
        404 | 410 => return Err("That link doesn't exist (any more). Copy it again from your calendar's settings.".into()),
        500..=599 => return Err(format!("The calendar's website had a problem (error {status}). Try again later.")),
        _ => return Err(format!("The website answered with an unexpected error ({status}).")),
    }
    let header = |name: &str| resp.headers().get(name).and_then(|v| v.to_str().ok()).map(str::to_string);
    let (etag, last_modified) = (header("etag"), header("last-modified"));
    let text = resp.body_mut().with_config().limit(MAX_BYTES).read_to_string().map_err(|e| friendly(&e))?;
    Ok(Fetched::Body { text, etag, last_modified })
}

/// Download the calendar at `input` (a web link or webcal:// link).
pub fn fetch(input: &str, etag: Option<&str>, last_modified: Option<&str>) -> Result<Fetched, String> {
    let urls = candidates(input)?;
    let mut last = String::new();
    for (i, url) in urls.iter().enumerate() {
        match get(url, etag, last_modified) {
            Ok(f) => return Ok(f),
            Err(e) => {
                last = e;
                // Only a failure to connect is worth trying the other (http) address for.
                if i + 1 < urls.len() && !last.starts_with("Couldn't connect") && !last.starts_with("A secure connection") {
                    break;
                }
            }
        }
    }
    Err(last)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};
    use std::net::TcpListener;

    /// Serve the given raw HTTP responses, one per connection, then stop.
    fn serve(responses: Vec<String>) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        std::thread::spawn(move || {
            for r in responses {
                let Ok((mut s, _)) = listener.accept() else { return };
                let mut buf = [0u8; 4096];
                let n = s.read(&mut buf).unwrap_or(0);
                let request = String::from_utf8_lossy(&buf[..n]).to_ascii_lowercase();
                // Echo whether the conditional header was sent, so the test can check it.
                let r = r.replace("{INM}", if request.contains("if-none-match: \"v1\"") { "yes" } else { "no" });
                let _ = s.write_all(r.as_bytes());
            }
        });
        format!("http://{addr}/family.ics")
    }

    fn ok(body: &str, extra: &str) -> String {
        format!("HTTP/1.1 200 OK\r\nContent-Type: text/calendar\r\nContent-Length: {}\r\n{extra}Connection: close\r\n\r\n{body}", body.len())
    }

    #[test]
    fn link_forms() {
        assert_eq!(candidates("webcal://cal.example.org/a.ics").unwrap(), ["https://cal.example.org/a.ics", "http://cal.example.org/a.ics"]);
        assert_eq!(candidates("WEBCALS://x.org/a").unwrap(), ["https://x.org/a"]);
        assert_eq!(candidates("  https://x.org/a.ics ").unwrap(), ["https://x.org/a.ics"]);
        assert_eq!(candidates("calendar.example.org/a.ics").unwrap(), ["https://calendar.example.org/a.ics"]);
        assert!(candidates("file:///etc/passwd").is_err() && candidates("ftp://x").is_err() && candidates("").is_err());
        assert!(candidates("https://x.org/a b.ics").is_err());
    }

    #[test]
    fn downloads_and_remembers_the_version() {
        let body = "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n";
        let url = serve(vec![ok(body, "ETag: \"v1\"\r\nLast-Modified: Mon, 07 Dec 2026 10:00:00 GMT\r\n"), "HTTP/1.1 304 Not Modified\r\nConnection: close\r\n\r\n".to_string()]);
        match fetch(&url, None, None).unwrap() {
            Fetched::Body { text, etag, last_modified } => {
                assert_eq!(text, body);
                assert_eq!(etag.as_deref(), Some("\"v1\""));
                assert_eq!(last_modified.as_deref(), Some("Mon, 07 Dec 2026 10:00:00 GMT"));
            }
            other => panic!("{other:?}"),
        }
        assert_eq!(fetch(&url, Some("\"v1\""), None).unwrap(), Fetched::NotModified);
    }

    #[test]
    fn explains_errors_in_plain_words() {
        let url = serve(vec!["HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".into()]);
        assert!(fetch(&url, None, None).unwrap_err().contains("doesn't exist"));
        let url = serve(vec!["HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".into()]);
        assert!(fetch(&url, None, None).unwrap_err().contains("private"));
        let url = serve(vec!["HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".into()]);
        assert!(fetch(&url, None, None).unwrap_err().contains("503"));
        // Nothing is listening here.
        let dead = {
            let l = TcpListener::bind("127.0.0.1:0").unwrap();
            format!("http://{}/x.ics", l.local_addr().unwrap())
        };
        assert!(fetch(&dead, None, None).unwrap_err().starts_with("Couldn't connect"));
    }

    #[test]
    fn follows_a_redirect() {
        let target = serve(vec![ok("BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n", "")]);
        let url = serve(vec![format!("HTTP/1.1 302 Found\r\nLocation: {target}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")]);
        assert!(matches!(fetch(&url, None, None).unwrap(), Fetched::Body { .. }));
    }
}
