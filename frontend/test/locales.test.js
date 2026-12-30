import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const de = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/locales/de.json'), 'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/locales/en.json'), 'utf8'));

function collectPaths(obj, prefix = '') {
  const entries = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(...collectPaths(value, fullKey));
    } else {
      entries.push([fullKey, value]);
    }
  }
  return entries;
}

test('locale key parity and non-empty strings between de.json and en.json', () => {
  const deEntries = collectPaths(de);
  const enEntries = collectPaths(en);

  assert.deepEqual(
    deEntries.map(([k]) => k),
    enEntries.map(([k]) => k),
    'de.json and en.json must share the exact same key structure'
  );

  for (const [key, val] of [...deEntries, ...enEntries]) {
    assert.equal(typeof val, 'string', `${key} must be a string`);
    assert.ok(val.trim().length > 0, `${key} must not be empty`);
  }
});

test('public repo neutral legal defaults without personal data', () => {
  const forbiddenPatterns = [/Kopernikusstraße/i, /8873531/, /Contabo/i, /daniel\.notthoff@gmail\.com/i];

  for (const [lang, locale] of [['de', de], ['en', en]]) {
    const { imprint, privacy } = locale.legal;

    assert.ok(imprint.defaultName, `${lang}: missing legal.imprint.defaultName`);
    assert.ok(imprint.defaultAddress, `${lang}: missing legal.imprint.defaultAddress`);
    assert.ok(imprint.defaultEmail, `${lang}: missing legal.imprint.defaultEmail`);
    assert.ok(imprint.phoneLine?.includes('{{phone}}'), `${lang}: legal.imprint.phoneLine must include {{phone}}`);
    assert.ok(imprint.emailLine?.includes('{{email}}'), `${lang}: legal.imprint.emailLine must include {{email}}`);

    assert.ok(privacy.overviewText?.includes('{{hostingNote}}'), `${lang}: legal.privacy.overviewText must include {{hostingNote}}`);
    assert.ok(privacy.rightsText?.includes('{{email}}'), `${lang}: legal.privacy.rightsText must include {{email}}`);

    const serializedLegal = JSON.stringify(locale.legal);
    for (const pattern of forbiddenPatterns) {
      assert.doesNotMatch(serializedLegal, pattern, `${lang}: legal block must not contain ${pattern}`);
    }
  }
});
