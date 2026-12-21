import { defineLocales, oloteoLocales } from 'olo-locale';
import { createLogger, memoryOutput } from 'olo-logger';
import { plain } from 'olo-rich-text/plain';
import { describe, expect, it } from 'vitest';
import { CatalogueSchema, createPhrases, oloteoPhrases, PhraseId, PhraseText } from './index.js';

class AppLocale extends defineLocales(oloteoLocales) {}

const toText = PhraseText.exporter(plain);

describe('oloteoPhrases', () => {
  it('is valid, in en-GB and de-DE, with the same keys in both', () => {
    const keys = new Map<string, Set<string>>();
    for (const source of oloteoPhrases) {
      const catalogue = CatalogueSchema.parse(source);
      expect(['en-GB', 'de-DE']).toContain(catalogue.locale);
      const id = `${catalogue.domain} ${catalogue.locale}`;
      keys.set(id, new Set(Object.keys(catalogue.phrases)));
    }
    for (const [id, set] of keys) {
      const [domain, locale] = id.split(' ');
      const other = keys.get(`${domain} ${locale === 'en-GB' ? 'de-DE' : 'en-GB'}`);
      expect([...set].sort(), id).toEqual([...(other ?? [])].sort());
    }
  });

  it('resolves every embed in both locales, without a fallback', () => {
    const output = memoryOutput();
    const phrases = createPhrases({
      locales: AppLocale,
      catalogues: oloteoPhrases,
      fallbackDomain: false,
      logger: createLogger({ app: 'test', outputs: [output] }),
    });
    for (const { domain, locale, phrases: entries } of oloteoPhrases) {
      for (const key of Object.keys(entries)) {
        const text = phrases.get(PhraseId.format({ domain, key }), { locale });
        expect(text?.lang).toBe(locale);
        expect(JSON.stringify(text), `${domain}_${key} in ${locale}`).not.toContain('"role":"embed"');
      }
    }
    expect(output.records.filter((record) => record.operation === 'phrases.missing')).toEqual([]);
  });

  it('declines the terms that the messages embed', () => {
    const phrases = createPhrases({ locales: AppLocale, catalogues: oloteoPhrases });
    const text = (id: string, locale: string, values?: Record<string, string>) => {
      const element = phrases.get(id, { locale, ...(values && { values }) });
      return element && toText(element);
    };
    expect(text('common_badRequest', 'de-CH')).toBe(
      'Einige Parameter Ihrer Anfrage entsprechen nicht den Vorgaben. Bitte überprüfen Sie Ihre Eingaben.',
    );
    expect(text('common_toManyRequests', 'de-DE')).toBe('Im Moment erhalten wir zu viele Anfragen von Ihnen.');
    expect(text('common_toManyRequests', 'en-US')).toBe('At the moment we are receiving too many requests from you.');
    expect(text('contentManagement_badPayload', 'de-DE', { part: 'Der Titel' })).toBe(
      'Der Titel des Inhalts Ihrer Anfrage entspricht nicht den Vorgaben.',
    );
    expect(text('contentManagement_referencedContentNotFound', 'de-DE', { links: 'a, b' })).toBe(
      'Einige der verlinkten Inhalte sind nicht vorhanden: a, b',
    );
    expect(text('contentManagement_notFound', 'en-GB')).toBe('The requested content is not available.');
  });
});
