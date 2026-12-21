import { describe, expect, it } from 'vitest';
import { CatalogueSchema, isTerm, PhraseId, PhraseText } from './index.js';
import { readSelector } from './phrase-text.js';

const catalogue = (phrases: Record<string, unknown>, domain = 'common') =>
  CatalogueSchema.safeParse({ domain, locale: 'de-DE', phrases });

/** The paths and messages of a failed check. */
const issuesOf = (result: ReturnType<typeof catalogue>) =>
  result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));

describe('PhraseId', () => {
  it('joins domain and key with _', () => {
    expect(PhraseId.format({ domain: 'common', key: 'notFound' })).toBe('common_notFound');
    expect(PhraseId.parse('contentManagement_badPayload')).toEqual({ domain: 'contentManagement', key: 'badPayload' });
    expect(PhraseId.isSame('common_notFound', { domain: 'common', key: 'notFound' })).toBe(true);
    expect(PhraseId.parse('notFound')).toBeUndefined();
  });
});

describe('CatalogueSchema', () => {
  it('turns phrases in the dialect into rich text', () => {
    const result = catalogue({ notFound: 'Der angeforderte [Inhalt](common_content){.embed} ist nicht verfügbar.' });
    expect(result.success).toBe(true);
    expect(result.data?.phrases['notFound']).toEqual({
      type: 'text',
      role: 'paragraph',
      content: [
        'Der angeforderte ',
        { type: 'placeholder', role: 'embed', content: { uri: 'common_content', label: 'Inhalt' } },
        ' ist nicht verfügbar.',
      ],
    });
  });

  it('accepts rich text as JSON, and gives the same data as the dialect', () => {
    const fromDialect = catalogue({ part: '[Teil]{key=part} fehlt.' });
    const fromJson = catalogue({ part: fromDialect.data?.phrases['part'] });
    expect(fromJson.data).toEqual(fromDialect.data);
    expect(Object.getPrototypeOf(fromJson.data?.phrases['part'])).toBe(Object.prototype);
  });

  it('accepts terms whose forms fit their word class', () => {
    const result = catalogue({
      content: {
        text: 'Inhalt',
        class: 'substantivum',
        forms: { genitiv: { singular: { masculinum: ['des', 'Inhalts'] } } },
      },
      save: { text: 'speichern', class: 'verbum', forms: { infinite: { particip: ['gespeichert'] } } },
      and: { text: 'und', class: 'coniunctio' },
      word: { text: 'Wort', class: 'substantivum' },
    });
    expect(result.error).toBeUndefined();
    const phrases = Object.values(result.data?.phrases ?? {});
    expect(phrases.every(isTerm)).toBe(true);
  });

  it('rejects forms that don\u2019t fit the word class', () => {
    // An unknown key is reported at the object that has it.
    expect(issuesOf(catalogue({ save: { text: 'speichern', class: 'verbum', forms: { genitiv: {} } } }))).toEqual([
      'phrases.save.forms',
    ]);
    expect(issuesOf(catalogue({ and: { text: 'und', class: 'coniunctio', forms: {} } }))).toEqual(['phrases.and']);
    expect(issuesOf(catalogue({ x: { text: 'x', class: 'noun' } }))).toEqual(['phrases.x.class']);
    expect(
      issuesOf(
        catalogue({ x: { text: 'x', class: 'substantivum', forms: { genitiv: { singular: { masculinum: [] } } } } }),
      ),
    ).toEqual(['phrases.x.forms.genitiv.singular.masculinum']);
  });

  it('rejects names with _ or other characters, and links that aren\u2019t phrase ids', () => {
    expect(issuesOf(catalogue({ not_found: 'x', ok: 'y' }))).toEqual(['phrases.not_found']);
    expect(issuesOf(catalogue({ ok: 'y' }, 'my_domain'))).toEqual(['domain']);
    expect(issuesOf(catalogue({ x: { role: 'embed', content: { uri: 'content' } } })).length).toBe(1);
  });

  it('rejects a selector part that isn\u2019t a category value', () => {
    const result = catalogue({ x: { role: 'embed', content: { uri: 'common_content', selector: ['genetiv'] } } });
    expect(result.success).toBe(false);
    expect(issuesOf(result)[0]).toMatch(/^phrases\.x\./);
  });

  it('reports every error with its path', () => {
    const result = CatalogueSchema.safeParse({
      domain: 'common',
      locale: 1,
      phrases: { a: 3, b: { text: '', class: 'pronomen' }, c: 'fine' },
    });
    expect(issuesOf(result).sort()).toEqual(['locale', 'phrases.a', 'phrases.b.text']);
  });
});

describe('PhraseText', () => {
  it('knows the category values, count and determiner as parts', () => {
    expect(PhraseText.definition.parts).toEqual(
      expect.arrayContaining([
        'genitiv',
        'plural',
        'distributive-plural',
        'perfect',
        'third',
        'particip',
        'count',
        'determiner',
      ]),
    );
  });

  it('reads a selector', () => {
    expect(readSelector(['genitiv', 'distributive-plural', 'determiner'])).toEqual({
      inflection: { casus: 'genitiv', numerus: 'distributivePlural' },
      count: false,
      determiner: true,
    });
    expect(readSelector(['particip', 'count'])).toEqual({
      inflection: {},
      nonfinity: 'particip',
      count: true,
      determiner: false,
    });
    expect(readSelector()).toEqual({ inflection: {}, count: false, determiner: false });
  });
});
