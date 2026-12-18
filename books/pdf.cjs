// Print book HTML files to PDF with the bundled Chromium. Usage: node pdf.cjs in.html out.pdf [title]
const { chromium } = require('playwright');
(async () => {
  const [, , input, output, title = ''] = process.argv;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + require('path').resolve(input), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const foot = `<div style="width:100%;font-size:8px;color:#667;font-family:'DejaVu Sans',sans-serif;display:flex;justify-content:center;gap:8px;padding:0 14mm" dir="rtl"><span>${title}</span><span>·</span><span class="pageNumber"></span></div>`;
  await page.pdf({ path: output, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>', footerTemplate: foot, margin: { top: '14mm', bottom: '16mm', left: '14mm', right: '14mm' } });
  await browser.close();
})();
