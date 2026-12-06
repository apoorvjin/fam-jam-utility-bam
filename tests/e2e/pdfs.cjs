const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const fs=require('fs');
  const img = fs.readFileSync(process.argv[2]+'/IMG_0001.jpg').toString('base64');
  let html = '<html><body style="font-family:sans-serif">';
  for (let i=1;i<=6;i++) html += `<div style="page-break-after:always"><h1>Family Tax Papers — page ${i}</h1><p>${'Lorem ipsum dolor sit amet. '.repeat(60)}</p>${i%2?`<img src="data:image/jpeg;base64,${img}" style="width:100%">`:''}</div>`;
  await p.setContent(html+'</body></html>');
  await p.pdf({ path: process.argv[2]+'/Tax_2026.pdf', format: 'A4' });
  await p.setContent('<h1>Lease agreement</h1><p>'+'Terms. '.repeat(400)+'</p><h1 style="page-break-before:always">Page two</h1>');
  await p.pdf({ path: process.argv[2]+'/Lease.pdf', format: 'Letter', landscape: false });
  await b.close();
})();
