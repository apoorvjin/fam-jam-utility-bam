//! A tiny web page, served only to this computer, that holds YouTube's own player.
//!
//! YouTube refuses to play inside pages that don't say where they are (error 153), and the app's own
//! window doesn't. So the player sits in a page with a normal address. Nothing is downloaded from
//! YouTube: the player streams the song as it would on any website.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{Ipv4Addr, Ipv6Addr, TcpListener, TcpStream};
use std::sync::OnceLock;
use std::time::Duration;

const PAGE: &str = include_str!("song_player.html");

/// The page's address, started the first time it is asked for.
#[tauri::command]
pub fn song_player() -> Result<String, String> {
    static ADDRESS: OnceLock<Result<String, String>> = OnceLock::new();
    ADDRESS.get_or_init(start).clone()
}

fn start() -> Result<String, String> {
    let bad = |e: std::io::Error| format!("The song player could not start ({e}).");
    let v4 = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(bad)?;
    let port = v4.local_addr().map_err(bad)?.port();
    // "localhost" means either of two addresses; answer on both when possible.
    let v6 = TcpListener::bind((Ipv6Addr::LOCALHOST, port)).ok();
    for l in [Some(v4), v6].into_iter().flatten() {
        std::thread::spawn(move || {
            for s in l.incoming().flatten() {
                std::thread::spawn(move || answer(s, port));
            }
        });
    }
    Ok(format!("http://localhost:{port}/song"))
}

fn answer(mut s: TcpStream, port: u16) {
    let _ = s.set_read_timeout(Some(Duration::from_secs(5)));
    let Ok(copy) = s.try_clone() else { return };
    let mut lines = BufReader::new(copy.take(16 * 1024)).lines().map_while(Result::ok);
    let first = lines.next().unwrap_or_default();
    let host = lines.take_while(|l| !l.is_empty()).find_map(|l| l.to_ascii_lowercase().strip_prefix("host:").map(|h| h.trim().to_string()));
    let _ = s.write_all(reply(&first, host.as_deref(), port).as_bytes());
}

fn reply(first: &str, host: Option<&str>, port: u16) -> String {
    let path = first.strip_prefix("GET ").and_then(|r| r.split([' ', '?']).next());
    // Only for this computer's own windows, whatever name a web page might have given us.
    if path != Some("/song") || host != Some(format!("localhost:{port}").as_str()) {
        return "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".into();
    }
    format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nReferrer-Policy: strict-origin-when-cross-origin\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{PAGE}",
        PAGE.len()
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serves_only_its_page_and_only_to_localhost() {
        let ok = reply("GET /song?v=abc HTTP/1.1", Some("localhost:5000"), 5000);
        assert!(ok.starts_with("HTTP/1.1 200") && ok.contains("youtube.com/iframe_api"));
        for (line, host) in [("GET /etc/passwd HTTP/1.1", "localhost:5000"), ("POST /song HTTP/1.1", "localhost:5000"), ("GET /song HTTP/1.1", "evil.example:5000")] {
            assert!(reply(line, Some(host), 5000).starts_with("HTTP/1.1 404"));
        }
    }

    #[test]
    fn answers_over_the_network() {
        let url = song_player().unwrap();
        let port: u16 = url.trim_start_matches("http://localhost:").split('/').next().unwrap().parse().unwrap();
        let mut s = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).unwrap();
        write!(s, "GET /song?v=x HTTP/1.1\r\nHost: localhost:{port}\r\n\r\n").unwrap();
        let mut text = String::new();
        s.read_to_string(&mut text).unwrap();
        assert!(text.starts_with("HTTP/1.1 200") && text.trim_end().ends_with("</html>"));
    }
}
