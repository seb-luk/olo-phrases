import { defineLocales, oloteoLocales } from 'olo-locale';
import { createLogger, memoryOutput } from 'olo-logger';
import { plain } from 'olo-rich-text/plain';
import { describe, expect, it } from 'vitest';
import { createPhrases, PhraseText, type PhraseTextElement } from './index.js';

class AppLocale extends defineLocales(oloteoLocales) {}

const toText = PhraseText.exporter(plain);
const text = (element: PhraseTextElement | undefined) => (element ? toText(element) : undefined);

const item = {
  unmarked: ['item'],
  class: 'substantivum',
  declination: {
    nominativ: { singular: { neutrum: ['the', 'item'] }, plural: { neutrum: ['the', 'items'] } },
  },
};

const content = {
  unmarked: ['Inhalt'],
  class: 'substantivum',
  declination: {
    nominativ: { singular: { masculinum: ['der', 'Inhalt'] }, plural: { masculinum: ['die', 'Inhalte'] } },
    genitiv: { singular: { masculinum: ['des', 'Inhalts'] }, plural: { masculinum: ['der', 'Inhalte'] } },
    dativ: { plural: { masculinum: ['den', 'Inhalten'] } },
  },
};

const save = {
  unmarked: ['speichern'],
  class: 'verbum',
  conjugation: {
    infinite: { particip: ['gespeichert'] },
    finite: {
      active: {
        indicativ: {
          present: { stative: { third: { singular: { neutrum: ['speichert'] }, plural: { neutrum: ['speichern'] } } } },
        },
      },
    },
  },
};

const catalogues = [
  {
    domain: 'common',
    locale: 'en-GB',
    phrases: { notFound: 'The requested [content](common_content){.embed} is not available.', content: 'content' },
  },
  {
    domain: 'common',
    locale: 'de-DE',
    phrases: {
      notFound: 'Der angeforderte [Inhalt](common_content){.embed} ist nicht verfügbar.',
      content,
      save,
      and: { unmarked: ['und'], class: 'coniunctio' },
    },
  },
  { domain: 'common', locale: 'de-CH', phrases: { greeting: 'Grüezi' } },
  { domain: 'search', locale: 'de-DE', phrases: { found: 'Gefunden' } },
];

/** A store with a logger whose records the spec can read. */
function setup(options: { catalogues?: readonly unknown[]; fallbackDomain?: string | false } = {}) {
  const output = memoryOutput();
  const logger = createLogger({ app: 'test', outputs: [output] });
  const phrases = createPhrases({ locales: AppLocale, catalogues, logger, ...options });
  const events = (name: string) => output.records.filter((record) => record.operation === name);
  return { phrases, events };
}

describe('createPhrases', () => {
  it('takes the phrase from the first locale of the request that has it', () => {
    const { phrases } = setup();
    expect(text(phrases.get('common_notFound', { locale: 'de-DE' }))).toBe(
      'Der angeforderte Inhalt ist nicht verfügbar.',
    );
    expect(text(phrases.get('common_notFound', { locale: ['fr-FR', 'en-GB'] }))).toBe(
      'The requested content is not available.',
    );
    expect(phrases.get('common_notFound', { locale: 'de-CH' })?.lang).toBe('de-DE');
    expect(phrases.get('common_greeting', { locale: 'de-CH' })?.lang).toBe('de-CH');
  });

  it('uses the default locale without a locale, and at the end of every request', () => {
    const { phrases } = setup();
    expect(phrases.get('common_notFound')?.lang).toBe('en-GB');
    expect(phrases.get('common_notFound', { locale: 'fr' })?.lang).toBe('en-GB');
  });

  it('reads ids as strings and as plain ids', () => {
    const { phrases } = setup();
    expect(phrases.get({ domain: 'search', key: 'found' }, { locale: 'de-DE' })).toEqual(
      phrases.get('search_found', { locale: 'de-DE' }),
    );
    expect(phrases.get('notAnId')).toBeUndefined();
  });

  it('looks in the fallback domain after all locales of the own domain, and records it once', () => {
    const { phrases, events } = setup();
    phrases.add({ domain: 'common', locale: 'en-GB', phrases: { found: 'Found' } });
    expect(phrases.get('search_found', { locale: ['en-GB', 'de-DE'] })?.lang).toBe('de-DE');
    expect(text(phrases.get('search_notFound', { locale: 'de-DE' }))).toBe(
      'Der angeforderte Inhalt ist nicht verfügbar.',
    );
    phrases.get('search_notFound', { locale: 'de-DE' });
    expect(events('phrases.fallback').map((record) => record.attributes)).toEqual([
      { phrase: 'search_notFound', locale: ['de-DE', 'en-GB'], used: 'common_notFound' },
    ]);
  });

  it('has no fallback domain with fallbackDomain: false', () => {
    const { phrases } = setup({ fallbackDomain: false });
    expect(phrases.get('search_notFound')).toBeUndefined();
    expect(setup({ fallbackDomain: 'search' }).phrases.get('common_found', { locale: 'de-DE' })).toBeDefined();
  });

  it('returns undefined for a missing phrase, and records it once per id and first locale', () => {
    const { phrases, events } = setup();
    expect(phrases.get('common_nothing', { locale: 'de-DE' })).toBeUndefined();
    phrases.get('common_nothing', { locale: 'de-DE' });
    phrases.get('common_nothing', { locale: 'en-GB' });
    expect(events('phrases.missing').map((record) => record.attributes)).toEqual([
      { phrase: 'common_nothing', locale: ['de-DE', 'en-GB'] },
      { phrase: 'common_nothing', locale: ['en-GB'] },
    ]);
  });

  it('tells with has whether a phrase exists, without recording anything', () => {
    const { phrases, events } = setup();
    expect(phrases.has('search_found', { locale: 'de-DE' })).toBe(true);
    expect(phrases.has('search_found')).toBe(false);
    expect(phrases.has('search_notFound')).toBe(true);
    expect(phrases.has('common_nothing')).toBe(false);
    expect([...events('phrases.missing'), ...events('phrases.fallback')]).toEqual([]);
  });

  it('replaces phrases with the same key when a catalogue is added later, and keeps the others', () => {
    const { phrases } = setup();
    phrases.add({ domain: 'common', locale: 'de_de', phrases: { notFound: 'Nicht da.' } });
    expect(text(phrases.get('common_notFound', { locale: 'de-DE' }))).toBe('Nicht da.');
    expect(phrases.has('common_save', { locale: 'de-DE' })).toBe(true);
  });

  it('throws for an invalid catalogue or an unsupported locale', () => {
    const { phrases } = setup();
    expect(() => phrases.add({ domain: 'common', locale: 'fr-FR', phrases: {} })).toThrow(TypeError);
    expect(() => phrases.add({ domain: 'common', locale: 'de-DE', phrases: { bad_key: 'x' } })).toThrow();
    expect(() => createPhrases({ locales: AppLocale, catalogues: [{}] })).toThrow();
  });

  it('accepts a term in the locale of its catalogue, and rejects one in another', () => {
    const { phrases } = setup();
    const word = { unmarked: ['Baum'], class: 'substantivum', genus: ['masculinum'] };
    phrases.add({ domain: 'common', locale: 'de-DE', phrases: { tree: { ...word, locale: 'de' } } });
    expect(text(phrases.get('common_tree', { locale: 'de-DE', form: { casus: 'genitiv' } }))).toBe('Baums');
    expect(() =>
      phrases.add({ domain: 'common', locale: 'de-DE', phrases: { tree: { ...word, locale: 'en-GB' } } }),
    ).toThrow(new TypeError('The term "tree" has the locale "en-GB", but its catalogue "common" is in "de-DE".'));
  });

  it('keeps two stores apart', () => {
    const one = createPhrases({ locales: AppLocale });
    const two = createPhrases({ locales: AppLocale });
    one.add({ domain: 'common', locale: 'en-GB', phrases: { only: 'one' } });
    expect(one.has('common_only')).toBe(true);
    expect(two.has('common_only')).toBe(false);
  });
});

describe('embeds, forms and values', () => {
  it('fills in an embedded term in the form of its selector', () => {
    const { phrases } = setup();
    phrases.add({
      domain: 'common',
      locale: 'de-DE',
      phrases: {
        part: 'Ein Teil [des Inhalts](common_content){.embed selector="genitiv determiner"}.',
        plain: 'Teil [Inhalts](common_content){.embed selector="genitiv"}.',
        many: 'Mit [Inhalten](common_content){.embed selector="dativ plural"}.',
      },
    });
    expect(text(phrases.get('common_part', { locale: 'de-DE' }))).toBe('Ein Teil des Inhalts.');
    expect(text(phrases.get('common_plain', { locale: 'de-DE' }))).toBe('Teil Inhalts.');
    expect(text(phrases.get('common_many', { locale: 'de-DE' }))).toBe('Mit Inhalten.');
    expect(phrases.get('common_part', { locale: 'de-DE' })).toEqual({
      type: 'text',
      role: 'paragraph',
      lang: 'de-DE',
      content: ['Ein Teil ', { type: 'text', role: 'phrase', content: 'des Inhalts', origin: 'common_content' }, '.'],
    });
  });

  it('gives the form of a term asked for with form, or its unmarked text', () => {
    const { phrases } = setup();
    expect(text(phrases.get('common_content', { locale: 'de-DE', form: { casus: 'genitiv' } }))).toBe('Inhalts');
    expect(text(phrases.get('common_content', { locale: 'de-DE', form: { casus: 'genitiv', determiner: true } }))).toBe(
      'des Inhalts',
    );
    expect(text(phrases.get('common_content', { locale: 'de-DE' }))).toBe('Inhalt');
    expect(text(phrases.get('common_and', { locale: 'de-DE', form: { casus: 'genitiv' } }))).toBe('und');
    expect(text(phrases.get('common_content', { locale: 'en-GB', form: { casus: 'genitiv' } }))).toBe('content');
  });

  it('chooses the form of a verb by its selector, also a nonfinite one', () => {
    const { phrases } = setup();
    phrases.add({
      domain: 'common',
      locale: 'de-DE',
      phrases: {
        done: 'Der Inhalt wurde [gespeichert](common_save){.embed selector="particip"}.',
        now: 'Sie [speichern](common_save){.embed selector="third plural"}.',
      },
    });
    expect(text(phrases.get('common_done', { locale: 'de-DE' }))).toBe('Der Inhalt wurde gespeichert.');
    expect(text(phrases.get('common_now', { locale: 'de-DE' }))).toBe('Sie speichern.');
  });

  it('leaves an embed that can\u2019t be found, and records it', () => {
    const { phrases, events } = setup();
    phrases.add({ domain: 'common', locale: 'de-DE', phrases: { lost: 'Ein [Wort](common_nowhere){.embed}.' } });
    const lost = phrases.get('common_lost', { locale: 'de-DE' });
    expect(text(lost)).toBe('Ein Wort.');
    expect(JSON.stringify(lost)).toContain('"role":"embed"');
    expect(events('phrases.missing').map((record) => record.attributes?.['phrase'])).toEqual(['common_nowhere']);
  });

  it('ends a cycle and keeps the placeholder there', () => {
    const { phrases } = setup();
    phrases.add({
      domain: 'common',
      locale: 'de-DE',
      phrases: { a: 'A [b](common_b){.embed}', b: 'B [a](common_a){.embed}', self: 'S [s](common_self){.embed}' },
    });
    expect(text(phrases.get('common_a', { locale: 'de-DE' }))).toBe('A B a');
    expect(text(phrases.get('common_self', { locale: 'de-DE' }))).toBe('S s');
  });

  it('fills in substitutes, in embedded phrases too', () => {
    const { phrases } = setup();
    phrases.add({
      domain: 'common',
      locale: 'de-DE',
      phrases: { part: '[Teil]{key=part} fehlt.', outer: 'Fehler: [x](common_part){.embed}' },
    });
    expect(text(phrases.get('common_part', { locale: 'de-DE', values: { part: 'Metadaten' } }))).toBe(
      'Metadaten fehlt.',
    );
    expect(text(phrases.get('common_outer', { locale: 'de-DE', values: { part: 'Titel' } }))).toBe(
      'Fehler: Titel fehlt.',
    );
    expect(text(phrases.get('common_part', { locale: 'de-DE' }))).toBe('Teil fehlt.');
  });

  it('chooses the numerus of an embed with count from the value count', () => {
    const { phrases } = setup();
    phrases.add({
      domain: 'common',
      locale: 'de-DE',
      phrases: {
        saved: '[n]{key=count} [Inhalte](common_content){.embed selector="count"} gespeichert.',
        one: '[n]{key=count} [Inhalt](common_content){.embed selector="count singular"}',
      },
    });
    phrases.add({
      domain: 'common',
      locale: 'en-GB',
      phrases: { item, saved: '[n]{key=count} [items](common_item){.embed selector="count"} saved.' },
    });
    const saved = (locale: string, count: unknown) =>
      text(phrases.get('common_saved', { locale, values: { count: count as number } }));
    expect(saved('de-DE', 0)).toBe('0 Inhalte gespeichert.');
    expect(saved('de-DE', 1)).toBe('1 Inhalt gespeichert.');
    expect(saved('de-DE', 1.5)).toBe('1,5 Inhalte gespeichert.');
    expect(saved('de-DE', 3)).toBe('3 Inhalte gespeichert.');
    expect(saved('en-GB', 1)).toBe('1 item saved.');
    expect(saved('en-GB', 1.5)).toBe('1.5 items saved.');
    expect(saved('de-DE', 'viele')).toBe('viele Inhalt gespeichert.');
    expect(text(phrases.get('common_one', { locale: 'de-DE', values: { count: 3 } }))).toBe('3 Inhalt');
  });

  it('takes an embed from the locale of the phrase around it before the caller\u2019s first locale', () => {
    const { phrases } = setup();
    phrases.add({ domain: 'common', locale: 'de-CH', phrases: { content: 'Inhaltli' } });
    // The message is only in de-DE, so its term comes from de-DE, not from de-CH.
    expect(text(phrases.get('common_notFound', { locale: 'de-CH' }))).toBe(
      'Der angeforderte Inhalt ist nicht verfügbar.',
    );
    // A phrase in de-CH takes the term from de-CH.
    phrases.add({ domain: 'common', locale: 'de-CH', phrases: { notFound: 'Kein [Inhalt](common_content){.embed}.' } });
    expect(text(phrases.get('common_notFound', { locale: 'de-CH' }))).toBe('Kein Inhaltli.');
  });

  it('gives an embed from another locale its lang', () => {
    const { phrases } = setup();
    phrases.add({ domain: 'common', locale: 'de-DE', phrases: { mixed: 'Siehe [x](common_english){.embed}.' } });
    phrases.add({ domain: 'common', locale: 'en-GB', phrases: { english: 'this' } });
    const mixed = phrases.get('common_mixed', { locale: 'de-DE' });
    expect(text(mixed)).toBe('Siehe this.');
    expect(mixed?.content).toEqual([
      'Siehe ',
      { type: 'text', role: 'phrase', content: 'this', lang: 'en-GB', origin: 'common_english' },
      '.',
    ]);
  });
});
