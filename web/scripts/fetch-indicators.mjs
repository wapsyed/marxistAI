// Download and trim the socioeconomic indicators used on the Statistics page.
// Sources: Gapminder Systema Globalis (CC BY 4.0), Our World in Data / UNDP /
// World Bank / UN / ILO (CC BY 4.0), OECD/AIAS ICTWSS via DBnomics.
//
// Usage (from web/):  npm run fetch-indicators
// Outputs:
//   web/lib/indicators-data.json   (bundled by the site)
//   web/data/indicators/SOURCES.md (provenance, coverage and licenses)

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const OUT_JSON = path.join(WEB_ROOT, 'lib', 'indicators-data.json');
const OUT_SOURCES = path.join(WEB_ROOT, 'data', 'indicators', 'SOURCES.md');
const UA = 'levantAI-indicators/1.0 (educational archive; https://levantai-br.vercel.app)';
const GM = 'https://raw.githubusercontent.com/open-numbers/ddf--gapminder--systema_globalis/master';

const HIGHLIGHTS = ['cub', 'chn', 'vnm', 'kor', 'bra', 'usa', 'ind', 'rus'];

async function getText(url, tries = 4) {
  let lastErr;
  for (let i = 1; i <= tries; i++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 60000);
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
  throw new Error(`Failed ${url}: ${lastErr}`);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') {
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const round = (v, d = 2) => (v == null || Number.isNaN(v) ? null : Number(Number(v).toFixed(d)));

function seriesFromGapminder(rows, valueCol, { minYear = 1950, maxYear = 2025 } = {}) {
  const out = {};
  for (const r of rows) {
    const code = r.geo;
    const year = Number(r.time);
    const val = Number(r[valueCol]);
    if (!code || !Number.isFinite(year) || !Number.isFinite(val)) continue;
    if (year < minYear || year > maxYear) continue;
    (out[code] ??= []).push([year, round(val, 2)]);
  }
  return out;
}

function seriesFromOwid(rows, valueKey, isoToCode, { minYear = 1950, maxYear = 2025 } = {}) {
  const out = {};
  for (const r of rows) {
    const code = isoToCode.get((r.Code || '').toUpperCase());
    const year = Number(r.Year);
    const val = Number(r[valueKey]);
    if (!code || !Number.isFinite(year) || !Number.isFinite(val)) continue;
    if (year < minYear || year > maxYear) continue;
    (out[code] ??= []).push([year, round(val, 3)]);
  }
  return out;
}

function coverage(series) {
  let minY = Infinity, maxY = -Infinity, n = 0;
  for (const arr of Object.values(series)) {
    for (const [y] of arr) { if (y < minY) minY = y; if (y > maxY) maxY = y; n++; }
  }
  return { countries: Object.keys(series).length, minYear: minY === Infinity ? null : minY, maxYear: maxY === -Infinity ? null : maxY, points: n };
}

async function main() {
  const sources = [];
  console.log('Downloading Gapminder entities…');
  const entRows = parseCsv(await getText(`${GM}/ddf--entities--geo--country.csv`));
  sources.push({ name: 'Gapminder Systema Globalis — entities', url: `${GM}/ddf--entities--geo--country.csv` });

  const countries = {};
  const isoToCode = new Map();
  for (const r of entRows) {
    if (r['is--country'] !== 'TRUE' || !r.country || !r.iso3166_1_alpha3) continue;
    countries[r.country] = {
      name: r.name,
      iso3: r.iso3166_1_alpha3.toUpperCase(),
      region4: r.world_4region || 'other',
      region6: r.world_6region || 'other',
    };
    isoToCode.set(r.iso3166_1_alpha3.toUpperCase(), r.country);
  }
  console.log(`  ${Object.keys(countries).length} countries`);

  async function gapminder(file, valueCol, opts) {
    const url = `${GM}/countries-etc-datapoints/${file}`;
    console.log('Downloading', file);
    const rows = parseCsv(await getText(url));
    sources.push({ name: `Gapminder — ${valueCol}`, url });
    const s = seriesFromGapminder(rows, valueCol, opts);
    // keep only known country entities
    for (const k of Object.keys(s)) if (!countries[k]) delete s[k];
    for (const k of Object.keys(s)) s[k].sort((a, b) => a[0] - b[0]);
    return s;
  }

  async function owid(slug, valueKey, opts) {
    const url = `https://ourworldindata.org/grapher/${slug}.csv?v=1&csvType=full&useColumnShortNames=false`;
    console.log('Downloading OWID', slug);
    const rows = parseCsv(await getText(url));
    sources.push({ name: `Our World in Data — ${slug}`, url });
    const s = seriesFromOwid(rows, valueKey, isoToCode, opts);
    for (const k of Object.keys(s)) s[k].sort((a, b) => a[0] - b[0]);
    return s;
  }

  const gini = await gapminder('ddf--datapoints--inequality_index_gini--by--geo--time.csv', 'inequality_index_gini', { minYear: 1960 });
  const agri = await gapminder('ddf--datapoints--agriculture_workers_percent_of_employment--by--geo--time.csv', 'agriculture_workers_percent_of_employment');
  const industry = await gapminder('ddf--datapoints--industry_workers_percent_of_employment--by--geo--time.csv', 'industry_workers_percent_of_employment');
  const services = await gapminder('ddf--datapoints--service_workers_percent_of_employment--by--geo--time.csv', 'service_workers_percent_of_employment');

  // Maddison covers Cuba through 2022 (World Bank income series does not report Cuba).
  const income = await owid('gdp-per-capita-maddison', 'GDP per capita', { minYear: 1990, maxYear: 2022 });
  const population = await owid('population', 'Population', { minYear: 1950, maxYear: 2023 });
  const healthSpending = await owid(
    'annual-healthcare-expenditure-per-capita',
    'Current health expenditure per capita, PPP (current international $)',
    { minYear: 2000 },
  );
  const life = await owid('life-expectancy', 'Life expectancy', { minYear: 1950 });
  const hdi = await owid('human-development-index', 'Human Development Index', { minYear: 1990 });
  const schooling = await owid('mean-years-of-schooling-long-run', 'Average years of schooling', { minYear: 1950 });
  const laborShare = await owid('labor-share-of-gdp', '10.4.1 - Labour share of GDP (%) - SL_EMP_GTOTL', { minYear: 2000 });

  // ---------- OECD/AIAS ICTWSS via DBnomics ----------
  async function dbnomics(dataset, valueLabel) {
    console.log('Downloading DBnomics OECD', dataset);
    const url = `https://api.db.nomics.world/v22/series/OECD/${dataset}?observations=1&limit=200`;
    sources.push({ name: `OECD/AIAS ICTWSS via DBnomics — ${valueLabel}`, url });
    const json = JSON.parse(await getText(url));
    const out = {};
    for (const doc of json.series.docs || []) {
      const iso3 = doc.dimensions?.REF_AREA;
      const code = isoToCode.get((iso3 || '').toUpperCase());
      if (!code || !Array.isArray(doc.period) || !Array.isArray(doc.value)) continue;
      const arr = [];
      for (let i = 0; i < doc.period.length; i++) {
        const y = Number(doc.period[i]);
        const v = Number(doc.value[i]);
        if (Number.isFinite(y) && Number.isFinite(v) && y >= 1960) arr.push([y, round(v, 2)]);
      }
      if (arr.length) out[code] = arr.sort((a, b) => a[0] - b[0]);
    }
    return out;
  }
  const unionDensity = await dbnomics('DSD_TUD_CBC@DF_TUD', 'Trade union density (% of employees)');
  const bargaining = await dbnomics('DSD_TUD_CBC@DF_CBC', 'Collective bargaining coverage (% of employees)');

  const data = {
    generated: new Date().toISOString().slice(0, 10),
    highlights: HIGHLIGHTS,
    countries,
    indicators: {
      income: { unit: 'PPP int-$ (2021 prices) per person per year', source: 'Maddison Project Database 2023 via Our World in Data', series: income },
      life: { unit: 'years', source: 'UN WPP via Our World in Data', series: life },
      population: { unit: 'people', source: 'UN WPP via Our World in Data', series: population },
      healthSpending: { unit: 'PPP int-$ per person per year (current)', source: 'WHO GHED via World Bank / Our World in Data', series: healthSpending },
      gini: { unit: 'index 0–100', source: 'Gapminder / World Bank', series: gini },
      agri: { unit: '% of employment', source: 'ILOSTAT via Gapminder', series: agri },
      industry: { unit: '% of employment', source: 'ILOSTAT via Gapminder', series: industry },
      services: { unit: '% of employment', source: 'ILOSTAT via Gapminder', series: services },
      hdi: { unit: 'index 0–1', source: 'UNDP via Our World in Data', series: hdi },
      schooling: { unit: 'years', source: 'Barro-Lee / UNDP via Our World in Data', series: schooling },
      laborShare: { unit: '% of GDP', source: 'ILOSTAT via Our World in Data', series: laborShare },
      unionDensity: { unit: '% of employees', source: 'OECD/AIAS ICTWSS', series: unionDensity },
      bargaining: { unit: '% of employees', source: 'OECD/AIAS ICTWSS', series: bargaining },
    },
  };

  mkdirSync(path.dirname(OUT_SOURCES), { recursive: true });
  mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  writeFileSync(OUT_JSON, JSON.stringify(data));

  const lines = [
    '# Indicator sources',
    '',
    `Generated: ${data.generated} by \`web/scripts/fetch-indicators.mjs\`.`,
    '',
    'Licenses: Gapminder Systema Globalis and Our World in Data datasets are CC BY 4.0;',
    'OECD/AIAS ICTWSS data via DBnomics are used with attribution. Each figure on the',
    'site names its source, latest year and methodological caveats.',
    '',
    '| Indicator | Coverage | Countries | Points |',
    '| --- | --- | ---: | ---: |',
  ];
  for (const [key, ind] of Object.entries(data.indicators)) {
    const c = coverage(ind.series);
    lines.push(`| ${key} (${ind.unit}) | ${c.minYear ?? '—'}–${c.maxYear ?? '—'} | ${c.countries} | ${c.points} |`);
    console.log(`${key}: ${c.minYear}-${c.maxYear}, ${c.countries} countries, ${c.points} points`);
  }
  lines.push('', '## URLs', '', ...sources.map((s) => `- ${s.name}: ${s.url}`), '');
  writeFileSync(OUT_SOURCES, lines.join('\n'));
  console.log('Wrote', path.relative(WEB_ROOT, OUT_JSON), 'and', path.relative(WEB_ROOT, OUT_SOURCES));
}

main().catch((err) => { console.error(err); process.exit(1); });
