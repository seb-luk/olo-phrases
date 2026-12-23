import { defineLocales, oloteoLocales } from 'olo-locale';
import { createLogger, memoryOutput } from 'olo-logger';
import { describe, expect, it } from 'vitest';
import { createPhrases, type Loader } from './index.js';

class AppLocale extends defineLocales(oloteoLocales) {}

type Tag = (typeof oloteoLocales.supported)[number];

/** Catalogues on a pretend server, by `domain locale`, and the calls of the loader. */
function setup(files: Record<string, unknown>, options: { fallbackDomain?: string | false } = {}) {
  const calls: string[] = [];
  const load: Loader<Tag> = async (domain, locale) => {
    calls.push(`${domain} ${locale}`);
    const file = files[`${domain} ${locale}`];
    if (file instanceof Error) throw file;
    return file;
  };
  const output = memoryOutput();
  const logger = createLogger({ app: 'test', outputs: [output] });
  const phrases = createPhrases({ locales: AppLocale, load, logger, ...options });
  return { phrases, calls, records: output.records, files };
}

const catalogue = (domain: string, locale: string, phrases: Record<string, unknown>) => ({ domain, locale, phrases });

describe('load', () => {
  it('loads the domains and the fallback domain in every locale of the request', async () => {
    const { phrases, calls } = setup({
      'search de-DE': catalogue('search', 'de-DE', { found: 'Gefunden' }),
      'common en-GB': catalogue('common', 'en-GB', { found: 'Found' }),
    });
    const report = await phrases.load(['search'], { locale: 'de-CH' });
    expect(calls.sort()).toEqual(
      ['search de-CH', 'search de-DE', 'search en-GB', 'common de-CH', 'common de-DE', 'common en-GB'].sort(),
    );
    expect(report.loaded).toEqual([
      { domain: 'search', locale: 'de-DE' },
      { domain: 'common', locale: 'en-GB' },
    ]);
    expect(report.missing).toHaveLength(4);
    expect(report.failed).toEqual([]);
    expect(phrases.get('search_found', { locale: 'de-CH' })?.lang).toBe('de-DE');
  });

  it('loads only the given domains with fallbackDomain: false', async () => {
    const { phrases, calls } = setup({}, { fallbackDomain: false });
    await phrases.load(['search']);
    expect(calls).toEqual(['search en-GB']);
  });

  it('loads each domain and locale once, also for overlapping calls', async () => {
    const { phrases, calls } = setup({ 'common en-GB': catalogue('common', 'en-GB', { a: 'A' }) });
    await Promise.all([phrases.load(['common']), phrases.load(['common'])]);
    const again = await phrases.load(['common']);
    expect(calls).toEqual(['common en-GB']);
    expect(again.loaded).toEqual([{ domain: 'common', locale: 'en-GB' }]);
  });

  it('remembers a missing catalogue, but tries a failed one again', async () => {
    const { phrases, calls, files } = setup({
      'search en-GB': new Error('offline'),
      'common en-GB': catalogue('common', 'en-GB', { bad_key: 'x' }),
    });
    const first = await phrases.load(['search', 'other'], { locale: 'en-GB' });
    expect(first.failed.map(({ domain }) => domain).sort()).toEqual(['common', 'search']);
    expect(first.missing).toEqual([{ domain: 'other', locale: 'en-GB' }]);
    expect(first.failed.find(({ domain }) => domain === 'search')?.error).toMatchObject({ message: 'offline' });

    files['search en-GB'] = catalogue('search', 'en-GB', { found: 'Found' });
    const second = await phrases.load(['search', 'other'], { locale: 'en-GB' });
    expect(second.loaded).toEqual([{ domain: 'search', locale: 'en-GB' }]);
    expect(calls.filter((call) => call === 'other en-GB')).toHaveLength(1);
    expect(calls.filter((call) => call === 'search en-GB')).toHaveLength(2);
    expect(phrases.has('search_found')).toBe(true);
  });

  it('never throws, and rejects a catalogue for another domain or locale', async () => {
    const { phrases } = setup({
      'common en-GB': catalogue('common', 'de-DE', { a: 'A' }),
      'search en-GB': 'not a catalogue',
    });
    const report = await phrases.load(['search']);
    expect(report.failed).toHaveLength(2);
    expect(phrases.has('common_a', { locale: 'de-DE' })).toBe(false);
  });

  it('records phrases.load with one child operation per catalogue', async () => {
    const { phrases, records } = setup({
      'common en-GB': catalogue('common', 'en-GB', { a: 'A', b: 'B' }),
      'search en-GB': new Error('offline'),
      'other en-GB': catalogue('other', 'en-GB', { bad_key: 'x' }),
    });
    await phrases.load(['search', 'other']);
    const ends = records.filter((record) => record.outcome !== undefined);
    const load = ends.find((record) => record.operation === 'phrases.load');
    expect(load?.outcome).toBe('success');
    expect(load?.result).toEqual({ loaded: 1, missing: 0, failed: 2 });
    const children = ends.filter((record) => record.operation === 'phrases.load-catalogue');
    expect(children.map((record) => [record.attributes?.['domain'], record.outcome]).sort()).toEqual([
      ['common', 'success'],
      ['other', 'rejected'],
      ['search', 'failed'],
    ]);
    expect(children.every((record) => record.parentId === load?.spanId)).toBe(true);
  });

  it('does nothing without a loader', async () => {
    const phrases = createPhrases({ locales: AppLocale });
    expect(await phrases.load(['common'])).toEqual({ loaded: [], missing: [], failed: [] });
  });
});
