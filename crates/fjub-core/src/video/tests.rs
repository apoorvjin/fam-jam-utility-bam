use std::path::{Path, PathBuf};

use super::probe::{parse, Hdr};
use super::render::{picture, render, Layer, Plan, Source};
use super::scan::{scan, Kind, Media};
use super::sound::{ClipSound, Music, Sound};
use super::*;
use crate::Progress;

fn engine() -> Engine {
    Engine::find(None).expect("these tests need FFmpeg: sudo apt-get install ffmpeg")
}

/// A test video, made with the computer's own FFmpeg (the small one shipped with the app can't draw test pictures).
fn film(dir: &Path, name: &str, filter: &str, more: &[&str]) -> PathBuf {
    let p = dir.join(name);
    let e = Engine { ffmpeg: "ffmpeg".into() };
    let (enc, opts) = e.h264().unwrap();
    let st = e.command().args(["-v", "error", "-y", "-f", "lavfi", "-i", filter]).args(more).args(["-c:v", enc]).args(opts).args(["-pix_fmt", "yuv420p"]).arg(&p).status().unwrap();
    assert!(st.success(), "could not make {name}");
    p
}

fn media(p: &Path) -> Media {
    let f = scan(&engine(), &[p.to_path_buf()], None, &Progress::none()).unwrap();
    f.files.into_iter().next().unwrap_or_else(|| panic!("{} not readable", p.display()))
}

fn tone(sec: f64, hz: f32) -> Vec<f32> {
    (0..(sec * sound::RATE as f64) as usize).flat_map(|i| { let v = 0.4 * (2.0 * std::f32::consts::PI * hz * i as f32 / sound::RATE as f32).sin(); [v, v] }).collect()
}

fn whole(s: usize, f: usize) -> Layer {
    Layer::Clip { s, f, c: [0.0, 0.0, 1.0, 1.0], d: [0.0, 0.0, 1.0, 1.0], a: 1.0, b: false }
}

fn near(got: &[u8], want: [u8; 3], by: u8) -> bool {
    got.iter().zip(want).all(|(a, b)| a.abs_diff(b) <= by)
}

/// A name that could be taken for something else (Windows doesn't allow the colon).
const ODD: &str = if cfg!(windows) { "a b, c.mp4" } else { "a b: c.mp4" };

#[test]
#[cfg(not(target_os = "macos"))]
fn reads_without_the_graphics_chip_when_that_gives_nothing() {
    let dir = tempfile::tempdir().unwrap();
    let path = film(dir.path(), "v.mp4", "testsrc2=s=320x180:r=30:d=1", &[]);
    let w = decode::Want { path, start: 0.0, length: 1.0, speed: 1.0, fps: 10.0, size: (160, 90), cut: None, hdr: Hdr::None, untagged: false, skim: false, work: dir.path().into() };
    // Only Macs have this one, so here it always fails at first.
    let mut f = decode::Frames::start(&engine(), &w, true).unwrap();
    assert!(f.go_to(5));
    assert_eq!(f.at, Some(5));
}

#[test]
fn reads_what_ffmpeg_says_about_an_iphone_video() {
    let p = parse(
        "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'IMG_1.MOV':\n  Metadata:\n    creation_time   : 2026-10-31T11:30:00.000000Z\n    com.apple.quicktime.creationdate: 2026-10-31T17:00:00+0530\n  Duration: 00:01:02.50, start: 0.000000, bitrate: 21000 kb/s\n  Stream #0:0[0x1](und): Video: hevc (Main 10) (hvc1 / 0x31637668), yuv420p10le(tv, bt2020nc/bt2020/arib-std-b67), 1920x1080, 20000 kb/s, 59.94 fps, 59.94 tbr, 600 tbn (default)\n      Metadata:\n        creation_time   : 2026-10-31T11:30:00.000000Z\n      Side data:\n        displaymatrix: rotation of -90.00 degrees\n  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 180 kb/s (default)\n",
    );
    assert_eq!((p.width, p.height, p.has_audio, p.hdr), (1080, 1920, true, Hdr::Hlg));
    assert_eq!(p.taken.as_deref(), Some("2026-10-31T17:00:00"), "the time where it was filmed");
    assert!((p.duration - 62.5).abs() < 1e-6 && (p.fps - 59.94).abs() < 1e-6 && !p.untagged);
}

#[test]
fn reads_songs_with_a_cover_and_old_camcorder_video() {
    let song = parse("  Duration: 00:03:10.10, start: 0.02\n  Stream #0:0: Audio: mp3, 44100 Hz, stereo\n  Stream #0:1: Video: mjpeg (Baseline), yuvj420p(pc), 600x600 [SAR 72:72 DAR 1:1], 90k tbr (attached pic)\n");
    assert_eq!((song.width, song.has_audio), (0, true));
    let dv = parse("  Duration: 00:00:10.00\n    Metadata:\n      creation_time   : 1904-01-01T00:00:00Z\n  Stream #0:0: Video: dvvideo, yuv420p, 720x576 [SAR 16:15 DAR 4:3], 28800 kb/s, 25 fps, 25 tbr\n");
    assert_eq!((dv.width, dv.height, dv.taken), (768, 576, None), "square pixels, and no made-up date");
}

#[test]
fn hdr_colours_become_ordinary_ones() {
    let grey = |h, v| hdr::to_sdr(h, [v; 3]);
    // Plain white in HLG is stored as 75 %. It should end up bright but not at the very top.
    let white = grey(Hdr::Hlg, 0.75);
    assert!(white[0] > 0.88 && white[0] < 0.98, "{white:?}");
    assert!((white[0] - white[1]).abs() < 0.01 && (white[1] - white[2]).abs() < 0.01, "stays neutral: {white:?}");
    let mut last = -1.0;
    for i in 0..=20 {
        let v = grey(Hdr::Hlg, i as f64 / 20.0)[1];
        assert!(v >= last, "brighter in, brighter out");
        last = v;
    }
    assert!(grey(Hdr::Pq, 0.58)[1] > 0.88 && grey(Hdr::Pq, 0.0)[1] < 0.01);
    let red = hdr::to_sdr(Hdr::Hlg, [0.6, 0.2, 0.2]);
    assert!(red[0] > red[1] * 2.0, "{red:?}");
}

/// A made-up song: a steady drum with the strong beat on every fourth.
fn song(bpm: f64, seed: u64, quiet_until: f64) -> (Vec<f32>, Vec<f64>) {
    let rate = 22_050.0;
    let mut r = seed.wrapping_mul(0x9e37_79b9_7f4a_7c15) | 1;
    let mut noise = move || { r ^= r << 13; r ^= r >> 7; r ^= r << 17; (r % 2000) as f32 / 1000.0 - 1.0 };
    let n = (rate * 60.0) as usize;
    let mut x: Vec<f32> = (0..n).map(|i| { let t = i as f32 / rate as f32; 0.12 * (1382.0 * t).sin() + 0.08 * (1740.0 * t).sin() + 0.02 * noise() }).collect();
    let first = 0.1 + (seed % 7) as f64 * 0.05;
    let beats: Vec<f64> = (0..).map(|k| first + k as f64 * 60.0 / bpm).take_while(|t| *t < 59.5).collect();
    for (k, b) in beats.iter().enumerate() {
        let loud = if *b < quiet_until { 0.4 } else { 1.0 };
        let mut hit = |at: f64, amp: f32, fall: f32, hz: f32| {
            for j in 0..4000usize {
                let (i, e) = ((at * rate) as usize + j, j as f32 / rate as f32);
                if i < n {
                    x[i] += amp * loud * (-e * fall).exp() * if hz > 0.0 { (2.0 * std::f32::consts::PI * hz * e).sin() } else { noise() };
                }
            }
        };
        hit(*b, if k % 4 == 0 { 0.9 } else { 0.35 }, 22.0, 70.0);
        if k % 2 == 1 { hit(*b, 0.25, 60.0, 0.0) }
        hit(*b + 30.0 / bpm, 0.07, 120.0, 0.0);
    }
    (x, beats)
}

#[test]
fn finds_the_beat() {
    for (i, bpm) in [84.0, 96.0, 104.0, 117.0, 128.0, 140.0].into_iter().enumerate() {
        let (x, real) = song(bpm, i as u64 + 3, 0.0);
        let s = beats::find(&x, 22_050);
        assert!((s.bpm - bpm).abs() < 1.0, "{bpm}: got {}", s.bpm);
        let off: Vec<f64> = s.beats.iter().map(|t| real.iter().map(|r| t - r).min_by(|a, b| a.abs().total_cmp(&b.abs())).unwrap()).collect();
        let good = off.iter().filter(|d| d.abs() < 0.04).count() as f64 / off.len() as f64;
        let mean = off.iter().sum::<f64>() / off.len() as f64;
        assert!(good > 0.95, "{bpm}: only {good:.2} on the beat");
        assert!(mean.abs() < 0.012, "{bpm}: {mean:.4}s early or late on average");
        let one = s.beats[s.strong + 8];
        let k = real.iter().position(|r| (r - one).abs() < 0.05).unwrap();
        assert_eq!(k % 4, 0, "{bpm}: the strong beat");
        assert_eq!((s.beats.len(), s.wave.len() >= 590), (s.energy.len(), true));
    }
}

#[test]
fn suggests_starting_where_the_song_gets_going() {
    let (x, _) = song(120.0, 5, 24.0);
    let s = beats::find(&x, 22_050);
    assert!((22.0..27.0).contains(&s.start), "{}", s.start);
}

#[test]
fn finds_photos_and_videos_by_day() {
    let d = tempfile::tempdir().unwrap();
    let sub = d.path().join("Goa 2026/day 2");
    std::fs::create_dir_all(&sub).unwrap();
    std::fs::create_dir_all(d.path().join("Photos.photoslibrary")).unwrap();
    film(&sub, ODD, "testsrc2=s=320x180:r=30:d=5", &["-metadata", "creation_time=2026-03-10T09:00:00Z"]);
    film(&sub, "other.mp4", "testsrc2=s=320x180:r=30:d=5", &["-metadata", "creation_time=2026-03-20T09:00:00Z"]);
    // A live photo: a picture and a short video of the same name.
    film(&sub, "IMG_7.mp4", "testsrc2=s=320x180:r=30:d=2", &["-metadata", "creation_time=2026-03-10T09:00:00Z"]);
    photo::photo(400, 300).save(sub.join("IMG_7.jpg")).unwrap();
    photo::photo(40, 30).save(d.path().join("Photos.photoslibrary/inside.jpg")).unwrap();
    std::fs::write(sub.join("broken.mp4"), b"nope").unwrap();
    std::fs::write(sub.join("notes.txt"), b"hello").unwrap();

    let all = scan(&engine(), &[d.path().to_path_buf()], None, &Progress::none()).unwrap();
    let names = |f: &scan::Found| f.files.iter().map(|m| m.path.file_name().unwrap().to_string_lossy().into_owned()).collect::<Vec<_>>();
    assert_eq!(names(&all), [ODD, "other.mp4", "IMG_7.jpg"], "oldest first, without the live photo's video");
    assert_eq!(all.unreadable.len(), 1);
    let v = &all.files[0];
    assert_eq!((v.width, v.height, v.kind, v.has_audio), (320, 180, Kind::Video, false));
    let some = scan(&engine(), &[d.path().to_path_buf()], Some(("2026-03-09".into(), "2026-03-11".into())), &Progress::none()).unwrap();
    assert_eq!(names(&some), [ODD]);
}

#[test]
fn picks_the_clear_lively_part_of_a_video() {
    let d = tempfile::tempdir().unwrap();
    // Four seconds of nearly black, four of a busy picture, four of the same thing badly out of focus.
    let p = film(d.path(), "v.mp4", "testsrc2=s=640x360:r=30:d=12,eq=brightness='if(lt(t,4),-0.9,0)':eval=frame,gblur=sigma=14:enable='gt(t,8)'", &[]);
    let m = media(&p);
    let list = moments::video_moments(&engine(), &m, d.path(), &Progress::none()).unwrap();
    let best = &list[0];
    assert!(best.start >= 3.4 && best.end <= 8.6, "{best:?}");
    assert!(list.iter().filter(|x| x.end <= 4.1 || x.start >= 7.9).all(|x| x.score < best.score - 0.1), "{list:#?}");
    assert!(best.peak >= best.start && best.peak <= best.end);
    for (i, a) in list.iter().enumerate() {
        assert!(list[i + 1..].iter().all(|b| a.end <= b.start + 1e-6 || b.end <= a.start + 1e-6), "moments don't overlap");
    }
}

#[test]
fn a_blurred_photo_scores_below_a_sharp_one_and_copies_look_alike() {
    let d = tempfile::tempdir().unwrap();
    let img = photo::photo(1200, 900);
    let save = |n: &str, i: &image::DynamicImage| { let p = d.path().join(n); i.to_rgb8().save(&p).unwrap(); p };
    let mark = |p: &Path| moments::photo_moment(p).unwrap().0;
    let sharp = mark(&save("a.png", &img));
    let soft = mark(&save("b.png", &img.blur(12.0)));
    let dark = mark(&save("c.png", &img.brighten(-170)));
    let copy = mark(&save("d.jpg", &img.resize_exact(800, 600, image::imageops::FilterType::Triangle)));
    assert!(sharp.score > soft.score + 0.1, "{} {}", sharp.score, soft.score);
    assert!(sharp.score > dark.score, "{} {}", sharp.score, dark.score);
    let code = |m: &moments::Moment| u64::from_str_radix(&m.look, 16).unwrap();
    assert!((code(&sharp) ^ code(&copy)).count_ones() <= 6);
}

#[test]
fn draws_clips_titles_and_changes_in_the_right_place() {
    let d = tempfile::tempdir().unwrap();
    // Left half red, right half blue; sideways in the file, like a phone held upright.
    let red = film(d.path(), "r.mp4", "color=red:s=640x360:r=30:d=3,drawbox=x=320:w=320:h=360:color=blue:t=fill", &[]);
    let pic = d.path().join("p.png");
    image::RgbImage::from_pixel(300, 300, image::Rgb([0, 200, 0])).save(&pic).unwrap();
    let title = d.path().join("t.png");
    image::RgbaImage::from_fn(90, 32, |x, _| if x < 45 { image::Rgba([255, 255, 255, 255]) } else { image::Rgba([0, 0, 0, 0]) }).save(&title).unwrap();
    let src = |p: &Path| Source { media: media(p), start: 0.5, length: 2.0, speed: 1.0 };
    let plan = Plan {
        width: 180,
        height: 320,
        fps: 30.0,
        sources: vec![src(&red), src(&pic)],
        overlays: vec![title],
        frames: vec![
            // Only the blue side, filling the frame.
            vec![Layer::Clip { s: 0, f: 5, c: [0.6, 0.0, 0.31640625, 1.0], d: [0.0, 0.0, 1.0, 1.0], a: 1.0, b: false }],
            // The whole picture over a soft copy, and a title half way down.
            vec![
                Layer::Clip { s: 0, f: 6, c: [0.0, 0.0, 0.31640625, 1.0], d: [0.0, 0.0, 1.0, 1.0], a: 1.0, b: true },
                Layer::Clip { s: 0, f: 6, c: [0.0, 0.0, 1.0, 1.0], d: [0.0, 0.34, 1.0, 0.316], a: 1.0, b: false },
                Layer::Over { o: 0, d: [0.25, 0.8, 0.5, 0.1], a: 1.0 },
            ],
            // Half way through a fade to the green photo, then a slide of it from the right.
            vec![whole(0, 7), Layer::Clip { s: 1, f: 0, c: [0.2, 0.0, 0.5, 1.0], d: [0.0, 0.0, 1.0, 1.0], a: 0.5, b: false }],
            vec![whole(0, 8), Layer::Clip { s: 1, f: 1, c: [0.0, 0.0, 1.0, 1.0], d: [0.75, 0.0, 1.0, 1.0], a: 1.0, b: false }, Layer::Fill { k: [255, 255, 255], a: 0.5 }],
        ],
        sound: Sound::default(),
    };
    let at = |n: usize, x: u32, y: u32| picture(&engine(), &plan, n, d.path()).unwrap().get_pixel(x, y).0;
    assert!(near(&at(0, 4, 160), [0, 0, 255], 12), "{:?}", at(0, 4, 160));
    assert!(near(&at(1, 20, 160), [255, 0, 0], 12) && near(&at(1, 160, 160), [0, 0, 255], 12));
    assert!(near(&at(1, 20, 40), [178, 0, 0], 14), "soft copy: {:?}", at(1, 20, 40));
    assert!(near(&at(1, 60, 270), [255, 255, 255], 3) && !near(&at(1, 110, 270), [255, 255, 255], 40));
    assert!(near(&at(2, 20, 160), [127, 100, 0], 12), "{:?}", at(2, 20, 160));
    assert!(near(&at(3, 160, 160), [127, 227, 127], 12) && near(&at(3, 20, 160), [255, 127, 127], 12));
}

#[test]
fn makes_a_video_with_music_and_sound() {
    let d = tempfile::tempdir().unwrap();
    let clip = film(d.path(), "c.mp4", "testsrc2=s=640x360:r=60:d=4", &["-f", "lavfi", "-i", "sine=f=900:d=4", "-c:a", "aac"]);
    let song = d.path().join("song.wav");
    sound::write_wav(&tone(8.0, 200.0), &song).unwrap();
    let m = media(&clip);
    assert!(m.has_audio);
    let plan = Plan {
        width: 360,
        height: 640,
        fps: 30.0,
        sources: vec![Source { media: m, start: 1.0, length: 4.0, speed: 2.0 }],
        overlays: vec![],
        frames: (0..60).map(|f| vec![Layer::Clip { s: 0, f, c: [0.3, 0.0, 0.31640625, 1.0], d: [0.0, 0.0, 1.0, 1.0], a: 1.0, b: false }]).collect(),
        sound: Sound {
            music: Some(Music { path: song, start: 2.0, gain: 1.0 }),
            clips: vec![ClipSound { path: clip.clone(), start: 1.0, length: 1.0, speed: 1.0, at: 0.5, gain: 1.0 }],
        },
    };
    let out = d.path().join("out/My reel.mp4");
    render(&engine(), &plan, &out, &d.path().join("work"), &Progress::none()).unwrap();
    let p = probe::probe(&engine(), &out).unwrap();
    assert_eq!((p.width, p.height, p.has_audio, p.fps), (360, 640, true, 30.0));
    assert!((p.duration - 2.0).abs() < 0.08, "{}", p.duration);
    assert_eq!(std::fs::read_dir(out.parent().unwrap()).unwrap().count(), 1, "nothing left over");
    assert!(std::fs::read_dir(d.path().join("work")).unwrap().next().is_none());

    // The song steps back while the clip is heard.
    let x = decode::samples(&engine(), &out, 0.0, None, 1.0, 8000, 1).unwrap();
    let level = |from: f64, hz: f64| {
        let s = &x[(from * 8000.0) as usize..][..2400];
        let (mut a, mut b) = (0.0, 0.0);
        for (i, v) in s.iter().enumerate() {
            let w = 2.0 * std::f64::consts::PI * hz * i as f64 / 8000.0;
            a += *v as f64 * w.cos();
            b += *v as f64 * w.sin();
        }
        (a * a + b * b).sqrt() / 1200.0
    };
    assert!(level(0.02, 200.0) > 0.25 && level(0.02, 900.0) < 0.02);
    assert!(level(0.9, 200.0) < 0.5 * level(0.02, 200.0) && level(0.9, 900.0) > 0.05, "{} {}", level(0.9, 200.0), level(0.9, 900.0));
}

#[test]
fn cancelling_leaves_nothing_behind() {
    let d = tempfile::tempdir().unwrap();
    let pic = d.path().join("p.png");
    photo::photo(300, 300).save(&pic).unwrap();
    let plan = Plan { width: 180, height: 320, fps: 30.0, sources: vec![Source { media: media(&pic), start: 0.0, length: 9.0, speed: 1.0 }], overlays: vec![], frames: (0..270).map(|f| vec![whole(0, f)]).collect(), sound: Sound::default() };
    let stop = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
    let s2 = stop.clone();
    let p = Progress::new(move |f, _| if f > 0.3 { s2.store(true, std::sync::atomic::Ordering::Relaxed) }, stop);
    let out = d.path().join("o/x.mp4");
    assert!(matches!(render(&engine(), &plan, &out, &d.path().join("w"), &p), Err(crate::Error::Cancelled)));
    assert!(!out.exists() && std::fs::read_dir(d.path().join("o")).unwrap().next().is_none());
}

#[test]
fn preview_pictures_are_kept_and_reused() {
    let d = tempfile::tempdir().unwrap();
    let p = film(d.path(), "c.mp4", "testsrc2=s=1280x720:r=30:d=4", &[]);
    let m = media(&p);
    let dir = d.path().join("cache");
    let s = preview::strip(&engine(), &m, 1.0, 1.0, 15.0, 360, &dir).unwrap();
    assert!((15..=16).contains(&s.len()), "{}", s.len());
    assert_eq!(image::open(&s[3]).unwrap().width(), 640);
    let when = std::fs::metadata(&s[3]).unwrap().modified().unwrap();
    assert_eq!(preview::strip(&engine(), &m, 1.0, 1.0, 15.0, 360, &dir).unwrap(), s);
    assert_eq!(std::fs::metadata(&s[3]).unwrap().modified().unwrap(), when);
    // Even at the very end there is a picture to show.
    assert!(preview::still(&engine(), &m, m.duration, 200, &dir).unwrap().exists());
}

mod photo {
    pub use crate::photo::testutil::photo;
}
