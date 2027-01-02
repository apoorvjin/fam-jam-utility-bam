// Drives the real desktop app (WebKitGTK webview) through tauri-driver: loads files into
// every tool, runs it, checks the files it wrote, and screenshots each step.
const { Builder, By, Key, until } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');

const FX = process.env.FX;
const OUT = process.env.SHOTS;
const APP = process.env.APP;
const results = [];
const log = (ok, name, info = '') => { results.push([!!ok, name]); console.log(ok ? 'PASS' : 'FAIL', name, info ? `— ${info}` : ''); };
const fx = (f) => path.join(FX, f);
const size = (f) => (fs.existsSync(fx(f)) ? fs.statSync(fx(f)).size : 0);

(async () => {
  const driver = await new Builder()
    .usingServer('http://127.0.0.1:4444/')
    .withCapabilities({ browserName: 'wry', 'tauri:options': { application: APP } })
    .build();
  await driver.manage().window().setRect({ width: 1280, height: 820 }).catch(() => {});
  const shot = async (name) => fs.writeFileSync(path.join(OUT, name + '.png'), await driver.takeScreenshot(), 'base64');
  const sleep = (ms) => driver.sleep(ms);
  const byText = (t, tag = '*') => By.xpath(`//${tag}[normalize-space(.)=${JSON.stringify(t)} or contains(normalize-space(.), ${JSON.stringify(t)}) and not(.//${tag}[contains(normalize-space(.), ${JSON.stringify(t)})])]`);
  const click = async (t, tag = 'button') => {
    const el = await driver.wait(until.elementLocated(byText(t, tag)), 8000);
    await driver.executeScript('arguments[0].scrollIntoView({block:"center"})', el);
    await el.click();
    await sleep(300);
  };
  const drop = (paths) => driver.executeScript(`window.dispatchEvent(new CustomEvent('fjub-drop', {detail: arguments[0]}))`, paths.map(fx));
  const tool = async (category, name, files, wait = 1500) => {
    await click(category); await click(name);
    if (files) { await drop(files); await sleep(wait); }
  };
  const runAndWait = async (label, timeout = 90000) => {
    const btn = await driver.wait(until.elementLocated(By.xpath(`(//aside)[last()]//button[contains(., ${JSON.stringify(label)})]`)), 15000);
    await driver.wait(until.elementIsEnabled(btn), 15000);
    await btn.click();
    const el = await driver.wait(until.elementLocated(By.xpath(`//*[normalize-space(.)='Done!'] | //*[contains(@style,'--danger')]`)), timeout);
    const card = await el.findElement(By.xpath('./ancestor::div[contains(@class,"rounded-2xl")][1]'));
    await sleep(400);
    return (await card.getText()).replace(/\n/g, ' | ');
  };
  const waitFile = (f, ms = 8000) => new Promise((res) => {
    const t0 = Date.now();
    const iv = setInterval(() => {
      if (fs.existsSync(fx(f))) { clearInterval(iv); res(true); } else if (Date.now() - t0 > ms) { clearInterval(iv); res(false); }
    }, 200);
  });
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null; // e.g. ONLY=calendar
  const step = async (name, fn) => {
    if (only && name !== 'welcome' && !only.test(name)) return;
    try { await fn(); } catch (e) { log(false, name, String(e).split('\n')[0]); await shot(`err-${name.replace(/\W+/g, '-')}`).catch(() => {}); console.log('on screen:', await driver.executeScript("return [...document.querySelectorAll('main, aside, [role=dialog]')].pop()?.innerText + ' / ' + (document.querySelector('[data-testid=stage]')?.innerText ?? '-')").then((t) => String(t).replace(/\n+/g, ' | ').slice(0, 900)).catch(() => '?')); }
  };

  try {
    // ------------------------------------------------------------------ first run
    await step('welcome', async () => {
      await sleep(2500);
      await shot('00-welcome');
      const name = await driver.wait(until.elementLocated(By.css('input[placeholder="Your first name"]')), 10000);
      await name.sendKeys('Priya');
      await click('Let’s go');
      await sleep(600);
      await shot('01-home-empty');
      log(true, 'welcome → home');
    });

    await step('home drop suggestions', async () => {
      await drop(['Tax_2026.pdf', 'Lease.pdf']);
      await sleep(800);
      await shot('02-home-drop-pdfs');
      const ok = (await driver.findElements(byText('Merge PDFs'))).length > 0;
      log(ok, 'home suggests tools for dropped PDFs');
    });

    await step('command palette', async () => {
      await driver.actions().keyDown(Key.CONTROL).sendKeys('k').keyUp(Key.CONTROL).perform();
      await sleep(400);
      await driver.actions().sendKeys('passport').perform();
      await sleep(500);
      await shot('03-command-palette');
      await driver.actions().sendKeys(Key.ESCAPE).perform();
      log(true, 'command palette (Ctrl+K) search');
    });

    await step('categories', async () => {
      await click('PDF tools'); await sleep(400); await shot('04-pdf-tools');
      await click('Photo tools'); await sleep(400); await shot('05-photo-tools');
      log(true, 'category pages');
    });

    // ------------------------------------------------------------------ PDF tools
    await step('pdf.merge', async () => {
      await tool('PDF tools', 'Merge PDFs', ['Tax_2026.pdf', 'Lease.pdf'], 2500);
      await shot('10-pdf-merge');
      const t = await runAndWait('Merge 2 PDFs');
      await shot('10-pdf-merge-done');
      log(await waitFile('Tax_2026 (merged).pdf'), 'Merge PDFs', t);
    });

    await step('pdf.split', async () => {
      await tool('PDF tools', 'Split PDF', ['Tax_2026.pdf'], 2500);
      const input = await driver.findElement(By.css('aside input[type="text"], aside input:not([type])'));
      await input.clear(); await input.sendKeys('1-2, 3-6');
      await sleep(500);
      await shot('11-pdf-split');
      const t = await runAndWait('Make 2 files');
      await shot('11-pdf-split-done');
      log(await waitFile('Tax_2026 (pages 1-2).pdf') && await waitFile('Tax_2026 (pages 3-6).pdf'), 'Split PDF by ranges', t);
    });

    await step('pdf.compress', async () => {
      await tool('PDF tools', 'Compress PDF', ['Tax_2026.pdf']);
      await shot('12-pdf-compress');
      const t = await runAndWait('Compress PDF');
      await shot('12-pdf-compress-done');
      log(await waitFile('Tax_2026 (compressed).pdf') && size('Tax_2026 (compressed).pdf') < size('Tax_2026.pdf'), 'Compress PDF (smaller)', t);
    });

    await step('pdf.toImages', async () => {
      await tool('PDF tools', 'PDF to images', ['Lease.pdf'], 3000);
      await shot('13-pdf-to-images');
      const t = await runAndWait('Save 2 images');
      await shot('13-pdf-to-images-done');
      log(await waitFile('Lease (page 1).jpg') && await waitFile('Lease (page 2).jpg'), 'PDF to images', t);
    });

    await step('pdf.fromImages', async () => {
      await tool('PDF tools', 'Photos to PDF', ['scan_page.png', 'IMG_0002_rotated.jpg'], 2000);
      await shot('14-photos-to-pdf');
      const t = await runAndWait('Make PDF from 2 photos');
      await shot('14-photos-to-pdf-done');
      log(await waitFile('scan_page.pdf'), 'Photos to PDF', t);
    });

    await step('pdf.organize', async () => {
      await tool('PDF tools', 'Organize pages', ['Tax_2026.pdf'], 4000);
      const del = await driver.findElements(By.css('button[aria-label="Delete page"]'));
      await driver.executeScript('arguments[0].click()', del[1]);
      await sleep(400);
      await shot('15-pdf-organize');
      const t = await runAndWait('Save 5 pages');
      await shot('15-pdf-organize-done');
      log(await waitFile('Tax_2026 (organized).pdf'), 'Organize pages (deleted one)', t);
    });

    await step('pdf.rotate', async () => {
      await tool('PDF tools', 'Rotate PDF', ['Lease.pdf']);
      await click('Upside down');
      const pages = await driver.findElement(By.css('aside input[type="text"], aside input:not([type])'));
      await pages.sendKeys('2');
      await sleep(400);
      await shot('16-pdf-rotate');
      const t = await runAndWait('Rotate');
      await shot('16-pdf-rotate-done');
      log(await waitFile('Lease (rotated).pdf'), 'Rotate PDF (page 2 upside down)', t);
    });

    await step('pdf.protect', async () => {
      await tool('PDF tools', 'Add password', ['Lease.pdf']);
      const pws = await driver.findElements(By.css('aside input[type="password"]'));
      await pws[0].sendKeys('family123'); await pws[1].sendKeys('family123');
      await shot('17-pdf-protect');
      const t = await runAndWait('Lock with password');
      await shot('17-pdf-protect-done');
      log(await waitFile('Lease (protected).pdf'), 'Add password', t);
    });

    await step('pdf.unlock', async () => {
      await tool('PDF tools', 'Remove password', ['Lease (protected).pdf'], 500);
      const pw = await driver.wait(until.elementLocated(By.css('input[placeholder^="This PDF has a password"]')), 10000);
      await pw.sendKeys('wrong'); await click('Unlock'); await sleep(900);
      const wrongShown = (await driver.findElements(byText('Wrong password', 'span'))).length > 0;
      await shot('18-pdf-unlock-wrong-password');
      await pw.clear(); await pw.sendKeys('family123'); await click('Unlock'); await sleep(1500);
      await shot('18-pdf-unlock');
      const t = await runAndWait('Remove password from 1 PDF');
      await shot('18-pdf-unlock-done');
      log(wrongShown && await waitFile('Lease (protected) (unlocked).pdf'), 'Remove password (wrong one rejected)', t);
    });

    await step('pdf.watermark', async () => {
      await tool('PDF tools', 'Watermark', ['Tax_2026.pdf'], 3000);
      await shot('19-pdf-watermark');
      const t = await runAndWait('Add watermark');
      await shot('19-pdf-watermark-done');
      log(await waitFile('Tax_2026 (watermarked).pdf'), 'Watermark', t);
    });

    await step('pdf.pageNumbers', async () => {
      await tool('PDF tools', 'Page numbers', ['Tax_2026.pdf'], 3000);
      await shot('20-pdf-page-numbers');
      const t = await runAndWait('Add page numbers');
      await shot('20-pdf-page-numbers-done');
      log(await waitFile('Tax_2026 (numbered).pdf'), 'Page numbers', t);
    });

    await step('pdf.sign', async () => {
      await tool('PDF tools', 'Sign PDF', ['Lease.pdf'], 2500);
      await drop(['signature.jpg']);
      await sleep(2000);
      await shot('21-pdf-sign');
      const t = await runAndWait('Place signature');
      await shot('21-pdf-sign-done');
      log(await waitFile('Lease (signed).pdf'), 'Sign PDF', t);
    });

    // ------------------------------------------------------------------ Photo tools
    await step('photo.resize passport', async () => {
      await click('Home'); await click('Passport photo 35×45 mm');
      await drop(['IMG_0001.jpg']); await sleep(2500);
      await shot('30-photo-resize-passport');
      const t = await runAndWait('Resize photo');
      await shot('30-photo-resize-passport-done');
      log(await waitFile('IMG_0001 (passport).jpg'), 'Resize: passport 35×45 mm preset', t);
    });

    await step('photo.resize exam', async () => {
      await click('Home'); await click('Exam / job form photo');
      await drop(['IMG_0001.jpg']); await sleep(2000);
      await shot('31-photo-resize-exam');
      const t = await runAndWait('Resize photo');
      await shot('31-photo-resize-exam-done');
      const s = size('IMG_0001 (exam).jpg');
      log(s >= 20 * 1024 && s <= 50 * 1024, 'Resize: exam photo within 20–50 KB', `${Math.round(s / 1024)} KB`);
    });

    await step('photo.compress', async () => {
      await tool('Photo tools', 'Compress photos', ['IMG_0001.jpg'], 2000);
      await shot('32-photo-compress');
      const t = await runAndWait('Compress');
      await shot('32-photo-compress-done');
      log(await waitFile('IMG_0001 (compressed).jpg') && size('IMG_0001 (compressed).jpg') < size('IMG_0001.jpg'), 'Compress photos (smaller)', t);
    });

    await step('photo.convert heic', async () => {
      await tool('Photo tools', 'Convert photos', ['IMG_0003.HEIC'], 0);
      await driver.wait(until.elementLocated(byText('1 iPhone HEIC photo', 'div')), 30000);
      await sleep(1000);
      await shot('33-photo-convert-heic');
      const t = await runAndWait('Convert to JPG');
      await shot('33-photo-convert-heic-done');
      log(await waitFile('IMG_0003.jpg'), 'Convert iPhone HEIC → JPG (next to original)', t);
    });

    await step('photo.edit', async () => {
      await tool('Photo tools', 'Crop & rotate', ['IMG_0002_rotated.jpg'], 2000);
      await click('Right');
      await click('1:1');
      await sleep(800);
      await shot('34-photo-edit');
      const t = await runAndWait('Save photo');
      await sleep(600);
      await shot('34-photo-edit-done');
      // The photo must still be drawn inside its frame: an animated result card once made WebKitGTK paint it elsewhere.
      const box = await driver.executeScript("const r=document.querySelector('img[alt=\"Photo to crop\"]').getBoundingClientRect();const k=devicePixelRatio;return [r.x+r.width*0.5,r.y+r.height*0.25].map(v=>Math.round(v*k))");
      const px = require('child_process').execFileSync('python3', ['-c', 'import sys;from PIL import Image;print(*Image.open(sys.argv[1]).convert("RGB").getpixel((int(sys.argv[2]),int(sys.argv[3]))))', path.join(OUT, '34-photo-edit-done.png'), String(box[0]), String(box[1])]).toString().trim().split(' ').map(Number);
      log(Math.max(...px) > 90, 'Crop & rotate: the photo stays in place after saving', `pixel ${px.join(',')}`);
      log(await waitFile('IMG_0002_rotated (edited).jpg'), 'Crop & rotate', t);
    });

    await step('photo.printSheet', async () => {
      await tool('Photo tools', 'Passport photo sheet', ['IMG_0001.jpg'], 2500);
      await shot('35-photo-print-sheet');
      const t = await runAndWait('Make sheet with');
      await shot('35-photo-print-sheet-done');
      log(await waitFile('IMG_0001 (print sheet).jpg'), 'Passport photo print sheet', t);
    });

    await step('photo.strip', async () => {
      await tool('Photo tools', 'Remove location', ['IMG_0001.jpg'], 2000);
      await shot('36-photo-remove-location');
      const t = await runAndWait('Clean photo');
      await shot('36-photo-remove-location-done');
      const out = (await waitFile('IMG_0001 (clean).jpg')) && fs.readFileSync(fx('IMG_0001 (clean).jpg'));
      // GPS IFD pointer tag 0x8825 must be gone.
      const gpsGone = out && !out.includes(Buffer.from([0x25, 0x88, 0x04, 0x00]));
      log(gpsGone, 'Remove location (GPS gone from file)', t);
    });

    await step('photo.rename', async () => {
      await tool('Photo tools', 'Rename photos', ['IMG_0001.jpg', 'logo.png'], 2000);
      await shot('37-photo-rename');
      const t = await runAndWait('Copy & rename 2 files');
      await shot('37-photo-rename-done');
      const dir = fx('Renamed');
      log(fs.existsSync(dir) && fs.readdirSync(dir).length === 2, 'Rename photos (copies)', fs.existsSync(dir) ? fs.readdirSync(dir).join(', ') : t);
    });


    // ------------------------------------------------------------------ Calendar
    // innerText, not getText: WebKit's getText skips text that is truncated with an ellipsis.
    const textOf = async (el) => (await driver.executeScript('return arguments[0].innerText', el)).replace(/\n+/g, ' | ');
    const asideText = async () => textOf(await driver.findElement(By.xpath('(//aside)[last()]')));
    const waitAside = async (text, ms = 15000) => {
      await driver.wait(async () => (await asideText()).includes(text), ms);
      await sleep(400);
      return asideText();
    };
    const chooseOption = async (label) => {
      const opt = await driver.findElement(By.xpath(`(//aside)[last()]//option[normalize-space(.)=${JSON.stringify(label)}]`));
      await opt.click();
      await sleep(200);
    };
    const ics = (f) => fs.readFileSync(fx(f), 'utf8');

    await step('calendar add events', async () => {
      await click('Calendar');
      await sleep(800);
      await shot('50-calendar-empty');
      await click('Add event');
      await (await driver.findElement(By.css('input[aria-label="Title"]'))).sendKeys("Riya's birthday 🎂");
      await chooseOption('Every year (birthdays)');
      await shot('51-calendar-new-event');
      await click('Add to calendar');
      await sleep(600);
      await click('Add event');
      await (await driver.findElement(By.css('input[aria-label="Title"]'))).sendKeys('Dentist');
      await click('All day', 'label');
      const times = await driver.findElements(By.css('input[aria-label="Start time"], input[aria-label="End time"]'));
      await driver.executeScript(`
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(arguments[0], '16:30'); arguments[0].dispatchEvent(new Event('input', {bubbles: true}));
        set.call(arguments[1], '17:15'); arguments[1].dispatchEvent(new Event('input', {bubbles: true}));`, times[0], times[1]);
      await chooseOption('Priya');
      await (await driver.findElement(By.css('input[aria-label="Location"]'))).sendKeys('Smile Dental, MG Road');
      await click('Add to calendar');
      await sleep(800);
      const t = await asideText();
      await shot('52-calendar-day');
      log(t.includes("Riya's birthday") && t.includes('Dentist') && t.includes('Priya'), 'Calendar: add a yearly birthday and a timed event', t);
    });

    await step('calendar import', async () => {
      await drop(['school.ics']);
      let t = await waitAside('Imported school.ics');
      await shot('53-calendar-import');
      const first = t.includes('4 added');
      await drop(['school.ics']);
      t = await waitAside('already up to date');
      const again = t.includes('4 unchanged');
      await drop(['school_v2.ics']);
      t = await waitAside('Imported school_v2.ics');
      await shot('54-calendar-import-update');
      const update = t.includes('1 added') && t.includes('1 updated') && t.includes('3 unchanged');
      log(first && again && update, 'Calendar: import adds, re-import changes nothing, changed file updates', t);
      await click('Undo this import');
      await sleep(600);
      await drop(['school_v2.ics']);
      t = await waitAside('Imported school_v2.ics');
      log(t.includes('1 added') && t.includes('1 updated'), 'Calendar: undo import, then import again', t);
    });

    await step('calendar export', async () => {
      await click('Export');
      await sleep(400);
      await drop(['Family.ics']); // update an existing file that has an event from another app
      let t = await waitAside('Updated Family.ics');
      await shot('55-calendar-export-update');
      let file = ics('Family.ics');
      const ok1 = file.includes('Book club (added on phone)') && file.includes("SUMMARY:Riya's birthday") && file.includes('RRULE:FREQ=YEARLY\r\n')
        && file.includes('SUMMARY:Parent\\, teacher meeting') && file.includes('TRIGGER:-PT30M') && (file.match(/BEGIN:VEVENT/g) || []).length === 8;
      log(ok1, 'Calendar: export updates an existing file and keeps its other events', t);

      await click('Update Family.ics');
      t = await waitAside('already up to date');
      log(t.includes('Family.ics is already up to date') && ics('Family.ics') === file, 'Calendar: exporting again changes nothing', t);

      // Delete "Winter break" here, then update the file: it is removed there too.
      await click('Winter break', 'span');
      await click('Delete event');
      await click('Delete', 'button');
      await sleep(600);
      await click('Export');
      await click('Update Family.ics');
      t = await waitAside('Updated Family.ics');
      file = ics('Family.ics');
      log(t.includes('1 removed') && !file.includes('Winter break') && file.includes('Book club'), 'Calendar: deleted event is removed from the file on update', t);
      await shot('56-calendar-export-removed');
    });

    await step('calendar views', async () => {
      await click('Home'); await sleep(800);
      await shot('57-home-coming-up');
      const home = await textOf(await driver.findElement(By.css('body')));
      await click('Calendar'); await sleep(600);
      await shot('58-calendar-month');
      log(home.includes('Coming up') && home.includes('Dentist'), 'Calendar: Home shows what is coming up', home.slice(home.indexOf('Coming up'), home.indexOf('Coming up') + 200));
    });


    // ------------------------------------------------------------------ Create tools, bills, resume
    const saveTo = async (name) => {
      await driver.executeScript('window.__fjubSavePath = arguments[0]', fx(name));
    };
    const typeInto = async (css, text) => {
      const el = await driver.findElement(By.css(css));
      await el.clear(); await el.sendKeys(text);
    };
    const head = (f, n) => fs.existsSync(fx(f)) ? fs.readFileSync(fx(f)).subarray(0, n) : Buffer.alloc(0);

    await step('create.qr', async () => {
      await click('Create'); await click('QR code maker');
      await sleep(800);
      const first = await driver.findElement(By.css('main input[type="text"], main input:not([type]), main textarea'));
      await first.clear(); await first.sendKeys('https://example.org/hello');
      await sleep(700);
      await shot('60-qr-maker');
      await saveTo('qr-made.png');
      await click('PNG');
      const ok = await waitFile('qr-made.png');
      await saveTo('qr-made.pdf');
      await click('PDF, one per page');
      const pdf = await waitFile('qr-made.pdf');
      log(ok && head('qr-made.png', 4).toString('hex') === '89504e47' && pdf && head('qr-made.pdf', 4).toString() === '%PDF', 'QR code maker: saves PNG and PDF');
    });

    await step('create.barcode', async () => {
      await click('Create'); await click('Barcode maker');
      await sleep(800);
      await click('Use an example', 'button');
      await sleep(600);
      await shot('61-barcode-maker');
      await saveTo('barcode-made.svg');
      await click('SVG');
      const ok = await waitFile('barcode-made.svg');
      log(ok && fs.readFileSync(fx('barcode-made.svg'), 'utf8').includes('<svg'), 'Barcode maker: saves SVG');
    });

    await step('create.resume', async () => {
      await click('Create'); await click('Resume builder');
      await click('Start with an example');
      await driver.wait(until.elementLocated(By.css('[data-testid="resume-preview"] canvas')), 20000);
      await sleep(1500);
      await shot('62-resume-builder');
      await saveTo('resume-made.pdf');
      await driver.findElement(By.css('[data-testid="resume-save-pdf"]')).click();
      const ok = await waitFile('resume-made.pdf', 15000);
      const { execFileSync } = require('child_process');
      let text = '';
      try { text = execFileSync('pdftotext', [fx('resume-made.pdf'), '-']).toString(); } catch (e) { text = String(e); }
      log(ok && head('resume-made.pdf', 4).toString() === '%PDF' && /Experience|EXPERIENCE/.test(text), 'Resume builder: preview renders, PDF saves with readable text', text.slice(0, 60).replace(/\n/g, ' '));
    });

    await step('bills', async () => {
      await click('Bills & renewals');
      await sleep(600);
      await shot('63-bills-empty');
      await click('Add a bill');
      await sleep(500);
      await typeInto('[role="dialog"] input[placeholder="Electricity bill"]', 'Broadband');
      await typeInto('[role="dialog"] input[inputmode="decimal"]', '1199');
      await shot('64-bills-editor');
      await click('Save');
      await sleep(900);
      await shot('65-bills-list');
      const t = await textOf(await driver.findElement(By.css('body')));
      const rows = await driver.findElements(By.css('[data-testid="bill-row"]'));
      log(rows.length === 1 && t.includes('Broadband') && t.includes('1,199'), 'Bills: add a bill and see it listed', t.slice(0, 120).replace(/\n/g, ' '));
      // The row's own button: a tab is called "Paid" too.
      await rows[0].findElement(By.xpath('.//button[contains(., "Paid")]')).click();
      await sleep(700);
      const next = await textOf(await driver.findElement(By.css('[data-testid="bill-row"]')));
      await driver.findElement(By.xpath('//main//button[normalize-space(.)="Paid" and not(ancestor::*[@data-testid="bill-row"])]')).click();
      await sleep(700);
      await shot('66-bills-paid');
      const paid = await textOf(await driver.findElement(By.css('main')));
      log(!next.includes('Due today') && /Broadband due /.test(paid) && paid.includes('1,199'), 'Bills: marking it paid moves it to next month and lists the payment', next);
    });

    await step('calendar people', async () => {
      await click('Calendar'); await sleep(600);
      await drop(['family.vcf']);
      const t = await waitAside('Imported birthdays from family.vcf', 8000).catch(() => '');
      await shot('67-calendar-birthdays');
      log(t.includes('2 added') && (await textOf(await driver.findElement(By.css('main')))).includes('Nani'), 'Calendar: drop a contacts file to add birthdays', t.slice(0, 160).replace(/\n/g, ' '));
    });

    await step('calendar holidays + print', async () => {
      await click('Holidays'); await sleep(900);
      await shot('68-calendar-holidays');
      await click('Print'); await sleep(900);
      await shot('69-calendar-print');
      log(true, 'Calendar: Holidays and Print panels open');
    });

    // ------------------------------------------------------------------ Invites
    await step('invites', async () => {
      const setVal = (sel, v) => driver.executeScript(`const e=document.querySelector(arguments[0]);const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(e,arguments[1]);e.dispatchEvent(new Event('input',{bubbles:true}));`, sel, v);
      const css = (s) => driver.findElement(By.css(s));
      const drawn = (s, ms = 15000) => driver.wait(until.elementLocated(By.css(`${s} canvas[data-ready="1"]`)), ms);
      const tab = async (t) => { await driver.findElement(By.xpath(`//*[@role="tab"][contains(., "${t}")]`)).click(); await sleep(500); };
      const saveAs = async (file, label) => { await driver.executeScript('window.__fjubSavePath = arguments[0]', fx(file)); await click(label); return waitFile(file, 20000); };
      await click('Invites');
      await drawn('main'); await sleep(2500);
      await shot('70-invites');
      const many = (await driver.findElements(By.css('[data-testid="occasion-card"]'))).length;
      await setVal('#inv-search', 'dinosaur'); await sleep(900);
      const dino = await driver.findElements(By.css('[data-testid="design-card"]'));
      log(many > 80 && dino.length === 1 && (await dino[0].getAttribute('data-design')) === 'dino', 'Invites: occasions to choose from, and searching the designs', `${many} occasions`);
      await setVal('#inv-search', ''); await sleep(300);
      await driver.findElement(By.xpath('//*[@role="radio"][text()="Traditional"]')).click(); await driver.findElement(By.css('[role="radio"][aria-label="Red"]')).click(); await drawn('main'); await sleep(3000);
      await driver.executeScript('document.querySelector("#inv-search").scrollIntoView()'); await sleep(1200);
      await shot('78-invites-by-style-and-colour');
      await click('Clear'); await sleep(400);
      await (await css('[data-occasion="birthday"]')).click(); await sleep(500);
      const choice = (await driver.findElements(By.css('[data-testid="design-card"]'))).length;
      log(choice > 110, 'Invites: every design can be used for any occasion', `${choice} designs`);
      await (await css('[data-testid="design-card"]')).click();
      await drawn('[data-testid="card-preview"]');
      await tab('Send');
      const fixes = (await textOf(await css('[data-testid="invite-problems"]')));
      log(/who it is for/.test(fixes) && /no date/.test(fixes) && /no place/.test(fixes), 'Invites: says what is missing before sending', fixes.replace(/\n/g, ' '));
      await tab('Words');
      const day = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
      for (const [k, v] of [['who', 'Riya'], ['date', day], ['start', '17:00'], ['end', '21:00'], ['venue', 'Lakeview Clubhouse'], ['address', '12 Palm Grove Road'], ['rsvpName', 'Priya'], ['rsvpPhone', '+91 98765 43210']]) await setVal(`#inv-${k}`, v);
      await css('button[aria-label="Edit the main line"]').then((e) => e.click()); await sleep(300);
      await shot('71-invite-words');
      log((await driver.executeScript('return document.activeElement.id')) === 'inv-headline' && (await css('#inv-headline').then((e) => e.getAttribute('value'))) === "Riya's Birthday Party", 'Invites: clicking the card opens the right box');
      await tab('Design'); await sleep(1500); await shot('72-invite-design');
      await drop(['IMG_0001.jpg']); await sleep(2500);
      await driver.findElement(By.css('button[aria-label="Add Cake"]')).click(); await sleep(500);
      await shot('73-invite-photo');
      await drop(['family.vcf']); await sleep(900);
      await setVal('textarea[aria-label="Add people"]', 'Anita Rao, +91 98111 22333, 4\nKabir, kabir@example.com, 2'); await click('Add to the list');
      const sel = await css('select[aria-label="Reply from Anita Rao"]');
      await sel.findElement(By.css('option[value="yes"]')).click(); await sleep(400);
      const people = (await driver.findElements(By.css('[data-testid="guest-row"]'))).length;
      const coming = await textOf(await css('[data-testid="count-yes"]'));
      await shot('74-invite-guests');
      log(people === 4 && coming.startsWith('4'), 'Invites: guests from a contacts file and typed list, with a head count', `${people} rows, ${coming.replace('\n', ' ')}`);
      await tab('Send'); await sleep(400);
      await driver.executeScript('window.__fjubLinks = []');
      await driver.findElement(By.xpath('//*[@data-testid="send-row"][contains(., "Anita")]//button')).click(); await sleep(400);
      const [link] = await driver.executeScript('return window.__fjubLinks');
      const text = decodeURIComponent(link || '');
      log(text.startsWith('https://wa.me/919811122333?text=Hi Anita Rao,') && text.includes("Riya's Birthday Party") && text.includes('Lakeview Clubhouse'), 'Invites: WhatsApp message for one guest', text.slice(0, 90).replace(/\n/g, ' '));
      await shot('75-invite-send');
      await click('Copy picture'); await sleep(1500);
      const copied = await textOf(await css('[role="status"]'));
      log(/Picture copied|Save it as a picture instead/.test(copied), 'Invites: copying the picture works or says what to do', copied);
      const png = await saveAs('riya.png', 'Save PNG'); await sleep(600);
      const head = png ? fs.readFileSync(fx('riya.png')) : Buffer.alloc(24);
      log(head.readUInt32BE(16) === 1500 && head.readUInt32BE(20) === 2100 && head.length > 100000, 'Invites: picture saved at print size', `${head.readUInt32BE(16)}×${head.readUInt32BE(20)}, ${head.length} bytes`);
      const print = await css('select:has(option[value="folded"])');
      await print.findElement(By.css('option[value="folded"]')).click(); await sleep(300);
      const pdf = await saveAs('riya-folded.pdf', 'Save PDF to print'); await sleep(600);
      const info = pdf ? require('child_process').execFileSync('pdfinfo', [fx('riya-folded.pdf')]).toString() : '';
      log(/Pages:\s+2/.test(info), 'Invites: folded card PDF has an outside and an inside');
      const ics = await saveAs('riya.ics', 'Save a calendar file for guests');
      log(ics && /SUMMARY:Riya's Birthday Party/.test(fs.readFileSync(fx('riya.ics'), 'utf8')), 'Invites: calendar file for guests');
      await click('Add to the family calendar'); await sleep(900);
      await click('Show'); await sleep(900);
      log((await textOf(await css('main'))).includes("Riya's Birthday Party"), 'Invites: the party is on the family calendar');
      await click('Invites'); await drawn('[data-testid="my-card"]'); await sleep(800);
      await shot('76-invites-my-cards');
      const card = await textOf(await css('[data-testid="my-card"]'));
      log(card.includes("Riya's Birthday Party") && card.includes('4 coming'), 'Invites: the card is kept in My cards', card.replace(/\n/g, ' '));
      await click('Wishes'); await (await css('[data-occasion="diwali"]')).click(); await sleep(500);
      await (await css('[data-testid="design-card"]')).click(); await drawn('[data-testid="card-preview"]');
      await driver.findElement(By.xpath('//*[@role="radiogroup"][@aria-label="Ready wording"]/button[last()]')).click();
      await setVal('#inv-from', 'शर्मा परिवार'); await sleep(900);
      await shot('77-wish-diwali-hindi');
      await tab('Send');
      log((await driver.findElements(By.css('[data-testid="invite-ready"]'))).length === 1, 'Invites: a signed greeting is ready to send');
      // Own colours, then a photo as the whole card, then a finished picture used as it is.
      await tab('Design'); await click('Choose my own'); await setVal('input[aria-label="Paper"]', '#0f3a4a'); await sleep(900);
      await shot('79-invite-own-colours');
      const px = () => driver.executeScript("const c=document.querySelector('[data-testid=card-preview] canvas');return [...c.getContext('2d').getImageData(Math.round(c.width*0.03),Math.round(c.height*0.6),1,1).data].slice(0,3)");
      const teal = await px();
      await drop(['IMG_0001.jpg']); await sleep(2500);
      const frame = await css('select:has(option[value="full"])');
      await frame.findElement(By.css('option[value="full"]')).click(); await sleep(1500);
      await shot('80-invite-photo-card');
      const words = (await driver.findElements(By.css('button[aria-label^="Edit "]'))).length;
      await driver.findElement(By.css('[role="switch"]')).click(); await sleep(1500);
      const none = (await driver.findElements(By.css('button[aria-label^="Edit "]'))).length;
      log(Math.abs(teal[2] - 0x4a) < 40 && teal[2] > teal[0] && words >= 3 && none === 0, 'Invites: own colours, a photo as the card, and a finished picture used as it is', `paper ${teal.join(',')}, ${words} → ${none} text areas`);
      await click('Invites');
    });

    // ------------------------------------------------------------------ Video Create
    await step('video', async () => {
      const cp = require('child_process');
      const css = (q) => driver.findElement(By.css(q));
      const txt = async (q) => (await driver.executeScript('return document.querySelector(arguments[0])?.innerText ?? ""', q)).replace(/\n+/g, ' | ');
      const tab = async (t) => { await driver.findElement(By.xpath(`//*[@role="tab"][contains(., "${t}")]`)).click(); await sleep(400); };
      const set = (q, v) => driver.executeScript(`const e=document.querySelector(arguments[0]);const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(e,arguments[1]);e.dispatchEvent(new Event('input',{bubbles:true}));`, q, v);
      const count = async (q) => (await driver.findElements(By.css(q))).length;
      const until_ = (f, ms = 30000) => driver.wait(f, ms);
      const ready = () => until_(async () => !(await txt('[data-testid="stage"]')).includes('Getting pictures'), 60000);
      const probe = (f) => JSON.parse(cp.execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f]).toString());
      const px = (x, y) => driver.executeScript(`const c=document.querySelector('[data-testid=stage] canvas');return [...c.getContext('2d').getImageData(Math.round(c.width*arguments[0]),Math.round(c.height*arguments[1]),1,1).data].slice(0,3)`, x, y);
      const lengths = async () => (await driver.executeScript(`return [...document.querySelectorAll('[data-testid=clip] button')].map(b=>parseFloat(b.getAttribute('aria-label').split(', ')[1]))`));

      // From a calendar event: only that trip's photos, without the dark one and the near-copy.
      await click('Calendar'); await drop(['goa.ics']); await sleep(1500);
      await click('Video Create'); await sleep(900); await shot('82-video-home');
      await click('From a calendar event'); await sleep(600);
      await set('input[aria-label="Search events"]', 'goa'); await sleep(300);
      await click('Goa trip'); await shot('83-video-event');
      await click('Find its photos and videos');
      await until_(async () => (await count('[data-testid="clip"]')) > 5, 60000); await ready(); await sleep(500);
      const added = await txt('[role="tabpanel"]');
      log(added.includes('Added 17 photos and 2 videos') && /1 near-copy and 1 blurry or dark/.test(added), 'Video: finds the photos and videos of a calendar event, and leaves out the dark and repeated ones', added.slice(0, 160));
      await shot('84-video-clips');

      // Own song: the beat is found, and every cut lands on it.
      await tab('Music'); await shot('85-video-music-empty');
      await drop(['Beach song.mp3']); await until_(async () => (await count('[data-testid="wave"]')) > 0);
      await sleep(1200); await shot('86-video-music');
      const bpm = parseInt(await txt('[data-testid="bpm"]'), 10); const ls = await lengths(); const beat = 60 / 110;
      log(Math.abs(bpm - 110) <= 1 && ls.length > 6 && ls.every((l) => Math.abs(l / beat - Math.round(l / beat)) < 0.14), 'Video: finds the beat of a song and cuts on it', `${bpm} bpm, ${ls.length} clips`);

      // Change a clip, then undo it.
      await (await css('[data-testid="clip"]:nth-child(2) button')).click(); await sleep(500);
      const before = (await lengths())[1];
      await (await css('button[aria-label="One beat longer"]')).click(); await sleep(400);
      const longer = (await lengths())[1];
      await click('Undo'); await sleep(300);
      const back = (await lengths())[1];
      const pic = () => driver.executeScript("return document.querySelector('[data-testid=stage] canvas').toDataURL().length + document.querySelector('[data-testid=stage] canvas').toDataURL().slice(-400)");
      const was = await pic(); await sleep(600); await shot('87-video-edit-clip');
      await (await css('[data-testid="swaps"] button')).click(); await ready(); await sleep(700);
      log(longer > before && back === before && (await pic()) !== was, 'Video: make a clip longer, undo, swap it for another moment', `${before} → ${longer} → ${back}s`);

      // Titles and stickers.
      await tab('Titles'); await (await css('button[aria-label="Back to the start"]')).click(); await driver.findElement(By.xpath('//button[normalize-space(.)="Title"]')).click(); await sleep(500);
      await set('#title-text', 'Goa, at last'); await sleep(300);
      await (await css('button[aria-label="Add Heart"], button[aria-label="Add ❤️"]')).click(); await sleep(400);
      await (await css('[data-testid="timeline"] button[title="Goa, at last"]')).click(); await sleep(900);
      await shot('88-video-titles');
      const box = await css('[data-testid="stage"] button[aria-label^="Title"]'); const y0 = (await box.getRect()).y;
      await driver.actions().move({ origin: box }).press().move({ origin: box, y: 60 }).release().perform(); await sleep(500);
      const y1 = (await (await css('[data-testid="stage"] button[aria-label^="Title"]')).getRect()).y;
      log(y1 - y0 > 40, 'Video: add a title and a sticker, and drag the title', `moved ${Math.round(y1 - y0)} px`);

      // Play: the time moves at the right speed.
      await (await css('button[aria-label="Play"]')).click(); await until_(async () => !(await txt('[data-testid="time"]')).startsWith('0:00.0'), 15000);
      const clock = async () => { const [m, s] = (await txt('[data-testid="time"]')).split(' / ')[0].split(':'); return [m * 60 + +s, Date.now()]; };
      const a = await clock(); await sleep(3000); const b = await clock(); await (await css('button[aria-label="Pause"]')).click();
      const rate = (b[0] - a[0]) / ((b[1] - a[1]) / 1000);
      log(Math.abs(rate - 1) < 0.1, 'Video: preview plays at the right speed', `${rate.toFixed(2)}×`);

      // Save it, and check the file itself.
      await tab('Finish'); await driver.executeScript('window.__fjubSavePath = arguments[0]', fx('Goa.mp4'));
      const look = async (t) => { await driver.executeScript(`const r=document.querySelector('[data-testid=timeline] > div > div:nth-child(2)');const b=r.getBoundingClientRect();const k=b.width/arguments[1];const e=(n)=>new PointerEvent(n,{bubbles:true,clientX:b.left+arguments[0]*k,clientY:b.top+4,pointerId:1,buttons:1,button:0});r.setPointerCapture=()=>{};r.dispatchEvent(e('pointerdown'));r.dispatchEvent(e('pointerup'));`, t, total); await sleep(500); };
      const [tm, ts] = (await txt('[data-testid="time"]')).split(' / ')[1].split(':'); const total = tm * 60 + +ts;
      await click('Save the video');
      await until_(async () => (await count('[data-testid="video-done"]')) > 0, 120000); await sleep(400); await shot('89-video-finish');
      const info = probe(fx('Goa.mp4')); const vs = info.streams.find((s) => s.codec_type === 'video'); const as = info.streams.find((s) => s.codec_type === 'audio');
      log(vs.codec_name === 'h264' && vs.width === 1080 && vs.height === 1920 && as?.codec_name === 'aac' && Math.abs(+info.format.duration - total) < 0.15, 'Video: saves an upright 1080 × 1920 MP4 with the song', `${vs.width}×${vs.height}, ${(+info.format.duration).toFixed(2)}s of ${total}s, ${Math.round(info.format.size / 1e6)} MB`);
      // What was on the screen is what is in the file.
      let worst = 0; let where = '';
      for (const t of [1.3, total * 0.4, total * 0.8]) {
        await look(t); const shown = +(await txt('[data-testid="time"]')).split(' / ')[0].split(':')[1];
        const raw = cp.execFileSync('ffmpeg', ['-v', 'error', '-ss', String(t + 0.01), '-i', fx('Goa.mp4'), '-frames:v', '1', '-vf', 'scale=108:192', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
        for (const [x, y] of [[0.15, 0.08], [0.85, 0.3], [0.5, 0.92], [0.2, 0.75]]) {
          const p = await px(x, y); const o = (Math.round(y * 192) * 108 + Math.round(x * 108)) * 3; const diff = Math.max(...p.map((c, i) => Math.abs(c - raw[o + i])));
          if (diff > worst) { worst = diff; where = `${t.toFixed(1)}s (${shown}) ${x},${y}: ${p} vs ${[...raw.subarray(o, o + 3)]}`; }
        }
      }
      log(worst < 40, 'Video: the saved video looks like the preview', `largest difference ${worst} of 255 at ${where}`);

      // A YouTube song whose player can't play it (no such video, or no internet): tap along instead. The song stays out of the file.
      await tab('Music'); await click('YouTube link');
      await set('input[aria-label="YouTube link"]', 'https://youtu.be/AAAAAAAAAAA?t=43'); await click('Use'); 
      await until_(async () => (await txt('[data-testid="song-dock"]')).includes('Open the song in my browser'), 25000);
      await driver.executeAsyncScript(`const done=arguments[arguments.length-1];let n=0;const t=setInterval(()=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'b',bubbles:true}));if(++n===12){clearInterval(t);done()}},500);`);
      await sleep(500); const tap = await txt('[data-testid="tap-result"]'); await shot('90-video-youtube');
      await tab('Finish'); const steps = await txt('[data-testid="song-steps"]'); await shot('91-video-instagram-steps');
      await click('Square'); await driver.executeScript('window.__fjubSavePath = arguments[0]', fx('Goa square.mp4')); await click('Save the video');
      await until_(async () => (await count('[data-testid="video-done"]')) > 0, 120000);
      const sq = probe(fx('Goa square.mp4')); const loud = cp.spawnSync('ffmpeg', ['-i', fx('Goa square.mp4'), '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString().match(/max_volume: (-?[\d.]+|-inf)/)?.[1];
      const silent = !sq.streams.some((s) => s.codec_type === 'audio') || loud === undefined || loud === '-inf' || +loud < -60;
      log(/^1(19|20|21) beats/.test(tap) && steps.includes('0:43.0') && sq.streams[0].width === 1080 && sq.streams[0].height === 1080 && silent, 'Video: tap along to a YouTube song; it is not in the saved video', `${tap} | loudest ${loud}`);

      await click('Video Create'); await sleep(1200); await shot('92-video-my-videos');
      log((await txt('[data-testid="my-video"]')).includes('Goa trip'), 'Video: kept in My videos', await txt('[data-testid="my-video"]'));
    });

    // ------------------------------------------------------------------ Views
    await step('views', async () => {
      await click('Recent'); await sleep(800); await shot('40-recent');
      const items = await driver.findElements(byText('Merge PDFs'));
      await click('Home'); await sleep(800); await shot('41-home-after-work');
      await click('Settings'); await sleep(500);
      const add = await driver.findElement(By.css('input[placeholder="Add someone, e.g. Mom"]'));
      await add.sendKeys('Mom', Key.ENTER); await sleep(500);
      await shot('42-settings-dark');
      await click('Light'); await sleep(600); await shot('43-settings-light');
      await click('Home'); await sleep(600); await shot('44-home-light');
      await click('PDF tools'); await click('Merge PDFs'); await drop(['Tax_2026.pdf', 'Lease.pdf']); await sleep(2500);
      await shot('45-merge-light');
      await click('Settings'); await click('Dark'); await sleep(300);
      log(items.length > 0, 'Recent / Settings / family member / light theme');
    });
  } finally {
    const logs = await driver.manage().logs().get('browser').catch(() => []);
    const errors = logs.filter((l) => l.level && l.level.name === 'SEVERE');
    if (errors.length) console.log('browser errors:\n' + errors.map((l) => l.message).join('\n'));
    await driver.quit();
    const passed = results.filter((r) => r[0]).length;
    console.log(`\n${passed}/${results.length} passed`);
    process.exitCode = passed === results.length ? 0 : 1;
  }
})();
