/**
 * Probe 10 — BabaLouise rental membership sales (read-only, 2026-12-14).
 *
 * Per month (Sep 2026 → current, BabaLouise account 519725):
 *   1. Membership Payments rows: plan name | count | new | $ sales  (plan names only)
 *   2. Sales Summary column headers + Total row, all staff vs. counted staff only —
 *      to see whether membership payments are already inside "Adjusted Total".
 * Logs plan names and dollar totals only: no client or staff names (public repo).
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { chromium } = require('playwright');

const scraperPath = path.join(__dirname, 'scraper.js');
let src = fs.readFileSync(scraperPath, 'utf8');
src = src.replace(/\nmain\(\)\.catch\([^\n]*\n?$/, '\n');
src += '\nmodule.exports = { ACCOUNTS, openAccount, generateReportUrl, prepareExcludedStaff, loadCache, settle };\n';
const m = new Module(scraperPath, module);
m.filename = scraperPath;
m.paths = Module._nodeModulePaths(__dirname);
m._compile(src, scraperPath);
const S = m.exports;

const MONTHS = [['2026-09-01', '2026-10-01'], ['2026-10-01', '2026-11-01'], ['2026-11-01', '2026-12-01'], ['2026-12-01', '2027-01-01']];

async function load(context, baseUrl, mutate) {
  const u = new URL(baseUrl);
  const s = JSON.parse(u.searchParams.get('settings') || '{}');
  mutate(s);
  u.searchParams.set('settings', JSON.stringify(s));
  const p = await context.newPage();
  try {
    await p.goto(u.toString(), { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(3500);
    return await p.evaluate(() => document.body?.innerText || '');
  } finally { await p.close(); }
}

(async () => {
  const account = S.ACCOUNTS.find(a => a.key === 'babalouise');
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const cache = S.loadCache();
    const counted = await S.prepareExcludedStaff(browser, account, cache);
    const { context, page, base } = await S.openAccount(browser, account);
    const memUrl = await S.generateReportUrl(page, base, 'Membership Payments', '/api/v1/reports/membership-payments', false);
    const salesUrl = await S.generateReportUrl(page, base, 'Sales Summary', '/api/v1/reports/total-sales', false);
    for (const [start, end] of MONTHS) {
      console.log(`\n===== ${start} .. ${end} =====`);
      const mem = await load(context, memUrl, s => { s.timePeriodStart = start; s.timePeriodEndExclusive = end; });
      const ml = mem.split('\n');
      const h = ml.findIndex(l => /^Name\tTotal\tNew\tSales/.test(l));
      if (h < 0) console.log('  [Mem] header not found; first lines:', ml.slice(0, 6).map(l => l.slice(0, 80)).join(' | '));
      else for (const l of ml.slice(h, h + 40)) { console.log('  [Mem]', l); if (l.startsWith('Total\t')) break; }
      for (const [label, ids] of [['all staff', null], ['counted staff', counted]]) {
        const t = await load(context, salesUrl, s => { s.timePeriodStart = start; s.timePeriodEndExclusive = end; if (ids) s.staffIds = ids; });
        const tl = t.split('\n');
        const head = tl.find(l => /^Date\t/.test(l));
        const tot = tl.find(l => /^Total\t/.test(l));
        console.log(`  [Sales ${label}] ${head || '(no header)'}`);
        console.log(`  [Sales ${label}] ${tot || '(no total row)'}`);
      }
    }
    await context.close();
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
