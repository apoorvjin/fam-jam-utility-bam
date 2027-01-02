// Checks Video Create with a YouTube song, using the real song page and a stand-in for YouTube's player
// (the tests must not depend on YouTube). Runs the built interface in Chromium with a stand-in for the app behind it.
// Usage: npm run build && node tests/e2e/song.cjs [screenshot-dir]
const http = require('http'); const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'); const OUT = process.argv[2];
const results = []; const log = (ok, name, info = '') => { results.push(!!ok); console.log(ok ? 'PASS' : 'FAIL', name, info ? `— ${info}` : ''); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = (fn) => new Promise((r) => { const s = http.createServer(fn); s.listen(0, '127.0.0.1', () => r(s)); });

// Pretends to be YouTube: a song that plays in real time, and starts a little after it is asked to.
const FAKE = `window.YT={Player:function(el,o){let t0=0,at=0,on=false,ev=o.events;const self=this;window.__song=self;t0=o.playerVars.start||0;
  this.getVideoData=()=>({title:'Sunny Days',author:'The Testers'});this.getDuration=()=>200;
  this.getCurrentTime=()=>on?t0+(performance.now()-at)/1000:t0;this.getPlayerState=()=>on?1:2;
  this.seekTo=(t)=>{t0=t;at=performance.now()};this.playVideo=()=>setTimeout(()=>{at=performance.now();on=true;ev.onStateChange({data:1})},400);
  this.pauseVideo=()=>{t0=self.getCurrentTime();on=false;ev.onStateChange({data:2})};setTimeout(()=>ev.onReady(),100)}};onYouTubeIframeAPIReady();`;

(async () => {
  const app = await serve((q, s) => { const p = path.join(ROOT, 'dist', q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(fs.readFileSync(p)); });
  const song = await serve((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html' }); s.end(fs.readFileSync(path.join(ROOT, 'src-tauri/src/song_player.html'))); });
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });  page.setDefaultTimeout(8000);
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  const fake = { on: true };
  await page.route('https://www.youtube.com/**', (r) => (fake.on ? r.fulfill({ contentType: 'text/javascript', body: FAKE }) : r.abort()));
  const look = (i) => (i * 2654435761 >>> 0).toString(16).padStart(8, '0').repeat(2);
  const media = Array.from({ length: 20 }, (_, i) => ({ id: `m${i}`, path: `/p/${i}.jpg`, kind: 'photo', width: 1200, height: 1600, duration: 0, taken: `2026-03-${String(1 + i).padStart(2, '0')}T10:00:00`, hdr: 'none', untagged: false, hasAudio: false, moments: [{ start: 0, end: 0, peak: 0, score: 0.7, x: 0.5, y: 0.5, faces: 0, sharp: 0.7, light: 0.5, motion: 0, sound: 0, look: look(i + 1) }] }));
  const clips = media.slice(0, 8).map((m, i) => ({ id: `c${i}`, media: m.id, from: 0, beats: 4, speed: 1, x: 0.5, y: 0.5, zoom: 1, whole: false, move: 'none', sound: 0, change: 'cut' }));
  const doc = { version: 1, folder: null, videos: [{ id: 'v', name: 'Test', updated: 1, shape: '9:16', media, music: { kind: 'none', bpm: 120 }, pace: 'medium', seconds: 30, pulse: false, clips, items: [], touched: false }] };
  await page.addInitScript(({ doc, song }) => {
    let n = 0; window.__calls = [];
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main', windowLabel: 'main' } },
      transformCallback: () => ++n, unregisterCallback() {}, convertFileSrc: () => "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='400'><rect width='300' height='400' fill='teal'/></svg>",
      invoke: async (cmd, a) => {
        window.__calls.push(cmd);
        if (cmd === 'store_get') return a.name === 'videos' ? doc : null;
        if (cmd === 'load_prefs') return { welcomed: true, profiles: [{ id: 'me', name: 'P', emoji: '🙂' }], activeProfile: 'me' };
        if (cmd === 'song_player') return song; if (cmd === 'path_exists') return true; if (cmd === 'video_still') return '/x.jpg';
        if (cmd === 'cal_state') return { events: [], sources: [] }; if (cmd === 'get_history' || cmd === 'cal_load') return [];
        return null;
      },
    };
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} };
  }, { doc, song: `http://localhost:${song.address().port}/song` });
  const text = (q) => page.locator(q).first().innerText();
  try {
    await page.goto(`http://127.0.0.1:${app.address().port}/`);
    await page.waitForTimeout(800);
    const skip = page.getByPlaceholder('Your first name'); if (await skip.count()) { await skip.fill('P'); await page.getByText('Let’s go').click(); }
    await page.getByRole('button', { name: 'Video Create' }).first().click();
    await page.getByTestId('my-video').getByRole('button').first().click();
    await page.getByRole('tab', { name: 'Music' }).click();
    await page.getByText('YouTube link').click();
    await page.getByLabel('YouTube link').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=20s');
    await page.getByRole('button', { name: 'Use', exact: true }).click();
    await page.getByText('Sunny Days').first().waitFor({ timeout: 8000 });
    log(await page.frames().find((f) => f.url().includes('/song')).evaluate(() => window.__song.getCurrentTime()) === 20, 'YouTube song: the player loads at the link’s moment and gives the song’s name');

    // The song has a beat every 0.5 s, from 20.30 s on. Tap on it, a little unevenly, the way a person would.
    await page.getByRole('button', { name: 'Tap' }).click();
    log(await page.getByText("The song isn't playing yet").count() === 1, 'YouTube song: tapping before it plays says what to do');
    const frame = page.frames().find((f) => f.url().includes('/song'));
    await frame.evaluate(() => { window.__song.seekTo(20); window.__song.playVideo(); });
    await page.waitForTimeout(600);
    await page.evaluate(() => window.addEventListener('message', (e) => { if (e.data?.tap) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true })); }));
    await frame.evaluate(() => new Promise((done) => {
      let next = 21.3; let n = 0;
      const t = setInterval(() => { if (window.__song.getCurrentTime() >= next + (((n * 7) % 5) - 2) * 0.008) { parent.postMessage({ tap: 1 }, '*'); next += 0.5; if (++n === 14) { clearInterval(t); done(); } } }, 2);
    }));
    await page.waitForTimeout(300);
    const going = await frame.evaluate(() => window.__song.getPlayerState() === 1);
    const tap = await text('[data-testid="tap-result"]'); const start = await page.getByLabel('Start of the song').inputValue();
    const [m, s] = start.split(':'); const at = m * 60 + +s; const off = Math.abs(((at - 20.3) / 0.5) - Math.round((at - 20.3) / 0.5)) * 0.5;
    log(/^1(19|20|21) beats/.test(tap) && off < 0.09 && going, 'YouTube song: tapping finds its beat and the start lands on one', `${tap.split('.')[0]}, starts at ${start}`);
    if (OUT) await page.screenshot({ path: path.join(OUT, 'song-tapped.png') });

    // Play: YouTube's player starts at the chosen moment, and the pictures follow it even though it starts late.
    await page.getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(3500);
    const time = await frame.evaluate(() => window.__song.getCurrentTime()); const shown = await text('[data-testid="time"]'); const t = +shown.split(' / ')[0].split(':')[1];
    log(Math.abs(time - at - t) < 0.2 && t > 2, 'YouTube song: the preview follows the song', `song ${(time - at).toFixed(2)}s in, pictures ${t}s in`);
    await page.getByRole('button', { name: 'Pause', exact: true }).click(); await page.waitForTimeout(200);
    log(await frame.evaluate(() => window.__song.getPlayerState() === 2), 'YouTube song: pausing the preview pauses the song');
    await page.getByRole('tab', { name: 'Finish' }).click();
    const steps = await text('[data-testid="song-steps"]');
    log(steps.includes('Sunny Days, The Testers') && steps.includes(start), 'YouTube song: the steps for Instagram name the song and its start', steps.replace(/\n+/g, ' ').slice(0, 230));
    if (OUT) await page.screenshot({ path: path.join(OUT, 'song-steps.png') });
    log(!errors.length, 'YouTube song: no errors on the page', errors.join(' | '));
  } catch (e) { log(false, 'YouTube song', `${String(e).split('\n')[0]} ${errors.join(' | ')}`); if (OUT) await page.screenshot({ path: path.join(OUT, 'song-error.png') }); }
  await browser.close(); app.close(); song.close();
  console.log(`${results.filter(Boolean).length}/${results.length} passed`); process.exitCode = results.every(Boolean) ? 0 : 1;
})();
