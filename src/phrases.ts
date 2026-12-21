import type { LocaleClass } from 'olo-locale';
import {
  conjugate,
  type Declination,
  decline,
  type InflectionRequest,
  type Nonfinity,
  type WordForm,
  type WordPart,
} from 'olo-locale/grammar';
import { type Logger, silentLogger } from 'olo-logger';
import type { SubstituteValue, VocabularyOf } from 'olo-rich-text';
import {
  type Catalogue,
  CatalogueSchema,
  conjugatedClasses,
  declinedClasses,
  isTerm,
  type Phrase,
  type Term,
} from './catalogue.js';
import { PhraseId, type PhraseIdData } from './phrase-id.js';
import { type FormSelection, PhraseText, type PhraseTextElement, readSelector } from './phrase-text.js';

/**
 * A function of the app that returns the catalogue of a domain in a locale, as raw data, or `undefined` if there is
 * none. It may return a promise.
 */
export type Loader<T extends string = string> = (domain: string, locale: T) => unknown;

/** The options of `createPhrases`. */
export interface PhrasesOptions<T extends string> {
  /** The class from `defineLocales` of `olo-locale`. Catalogues must be in its supported locales. */
  readonly locales: LocaleClass<T>;
  /** Catalogues as raw data. A catalogue later in the list replaces phrases with the same key. */
  readonly catalogues?: readonly unknown[];
  /** Loads catalogues on demand, through `load`. */
  readonly load?: Loader<T>;
  /** The domain to look in when a phrase isn't in its own. `common` by default, `false` turns it off. */
  readonly fallbackDomain?: string | false;
  /** Records the operation `phrases.load` and the events `phrases.fallback` and `phrases.missing`. */
  readonly logger?: Logger;
}

/** A value for a substitute: a string, a number or rich text of phrases. */
export type PhraseValue = SubstituteValue<VocabularyOf<typeof PhraseText>>;

/** The form of a term that `get` returns. */
export interface FormRequest extends InflectionRequest {
  /** A nonfinite form of a verb, such as `particip`. */
  readonly nonfinity?: Nonfinity;
  /** Whether a noun keeps its determiner. */
  readonly determiner?: boolean;
}

/** The options of `get`. */
export interface GetOptions {
  /** A tag or a request: a list of tags, best first. Without one, the default locale. */
  readonly locale?: string | readonly unknown[];
  /** Values for the substitutes, by key. A number in `count` also chooses the numerus of embeds with `count`. */
  readonly values?: Readonly<Record<string, PhraseValue>>;
  /** The form, if the phrase is a term. */
  readonly form?: FormRequest;
}

/** What `load` did, for each domain and locale it asked the loader for. */
export interface LoadReport<T extends string = string> {
  readonly loaded: readonly { readonly domain: string; readonly locale: T }[];
  readonly missing: readonly { readonly domain: string; readonly locale: T }[];
  readonly failed: readonly { readonly domain: string; readonly locale: T; readonly error: unknown }[];
}

/** A store of phrases, created by `createPhrases`. */
export interface Phrases<T extends string = string> {
  /**
   * The phrase as rich text, in the first locale of the request that has it, with embedded phrases filled in, the
   * forms chosen and the values in place. Its `lang` is the locale it was found in. `undefined` if there is none.
   */
  get(id: string | PhraseIdData, options?: GetOptions): PhraseTextElement | undefined;
  /** Whether `get` would find the phrase, in its own domain or the fallback domain. Records nothing. */
  has(id: string | PhraseIdData, options?: Pick<GetOptions, 'locale'>): boolean;
  /** Checks a catalogue and adds it. Throws a `ZodError` or a `TypeError` if it isn't valid. */
  add(catalogue: unknown): void;
  /**
   * Loads the catalogues of the domains, and of the fallback domain, in every locale of the request, through the
   * loader. Each is loaded once. Never throws: failures are logged and reported, and tried again next time.
   */
  load(domains: readonly string[], options?: Pick<GetOptions, 'locale'>): Promise<LoadReport<T>>;
}

/** A domain and a locale. */
interface Pair<T extends string> {
  readonly domain: string;
  readonly locale: T;
}

/** How loading one catalogue ended. */
type LoadOutcome = { readonly status: 'loaded' | 'missing' } | { readonly status: 'failed'; readonly error: unknown };

/** A phrase that was found, with where it was found. */
interface Found<T extends string> {
  readonly phrase: Phrase;
  readonly domain: string;
  readonly locale: T;
}

/** The text of a word part: a compound is joined without a space. */
const partText = (part: WordPart): string => (typeof part === 'string' ? part : part.join(''));

/** The text of a word form, with or without its determiner. */
const formText = (form: WordForm, determiner: boolean): string =>
  form.length === 1 ? partText(form[0]) : determiner ? `${form[0]} ${partText(form[1])}` : partText(form[1]);

const isDeclined = (term: Term): term is Term & { readonly forms?: Declination } =>
  (declinedClasses as readonly string[]).includes(term.class);

const isConjugated = (term: Term): term is Extract<Term, { class: 'verbum' }> =>
  (conjugatedClasses as readonly string[]).includes(term.class);

/** The text of a term in the form that is asked for, or its unmarked text. */
function termText(term: Term, language: string, selection: FormSelection): string {
  if (isDeclined(term) && term.forms) {
    const form = decline(term.forms, language, selection.inflection);
    if (form) return formText(form, selection.determiner);
  }
  if (isConjugated(term) && term.forms) {
    const form = selection.nonfinity
      ? term.forms.infinite?.[selection.nonfinity]
      : conjugate(term.forms, language, selection.inflection);
    if (form) return form.join(' ');
  }
  return term.text;
}

/** Adds the count of the values to a selection that asks for it, unless it names a numerus. */
function withCount(selection: FormSelection, values: GetOptions['values']): FormSelection {
  const count = values?.['count'];
  if (!selection.count || typeof count !== 'number' || selection.inflection.numerus) return selection;
  return { ...selection, inflection: { ...selection.inflection, count } };
}

/**
 * Creates a store of phrases. The app passes its locale definition, and catalogues as data or a loader. There is no
 * global state: two stores don't see each other's catalogues. Throws if a catalogue that is passed in isn't valid.
 *
 * @example
 * const phrases = createPhrases({ locales: AppLocale, catalogues: oloteoPhrases, logger });
 * phrases.get('common_notFound', { locale: 'de-CH' });
 */
export function createPhrases<T extends string>(options: PhrasesOptions<T>): Phrases<T> {
  const { locales, load: loader } = options;
  const logger = options.logger ?? silentLogger;
  const fallbackDomain = options.fallbackDomain === undefined ? 'common' : options.fallbackDomain;

  /** domain → locale → key → phrase */
  const store = new Map<string, Map<T, Map<string, Phrase>>>();
  /** The events recorded already, so each is recorded once per id and first locale. */
  const recorded = new Set<string>();

  const record = (event: 'phrases.fallback' | 'phrases.missing', id: string, request: readonly T[], used?: string) => {
    const once = `${event} ${id} ${request[0]}`;
    if (recorded.has(once)) return;
    recorded.add(once);
    logger.event(event, { phrase: id, locale: [...request], ...(used !== undefined && { used }) });
  };

  const addCatalogue = (catalogue: Catalogue, locale: T) => {
    let byLocale = store.get(catalogue.domain);
    if (!byLocale) store.set(catalogue.domain, (byLocale = new Map()));
    let byKey = byLocale.get(locale);
    if (!byKey) byLocale.set(locale, (byKey = new Map()));
    for (const [key, phrase] of Object.entries(catalogue.phrases)) byKey.set(key, phrase);
  };

  /** Checks raw data as a catalogue in a supported locale. */
  const check = (raw: unknown): { catalogue: Catalogue; locale: T } => {
    const catalogue = CatalogueSchema.parse(raw);
    const locale = locales.from(catalogue.locale);
    if (locale === undefined) {
      throw new TypeError(`The locale "${catalogue.locale}" of the catalogue "${catalogue.domain}" isn't supported.`);
    }
    return { catalogue, locale };
  };

  const find = (id: PhraseIdData, request: readonly T[]): Found<T> | undefined => {
    const key = String(id.key);
    const domains = [String(id.domain)];
    if (fallbackDomain !== false && fallbackDomain !== domains[0]) domains.push(fallbackDomain);
    for (const domain of domains) {
      for (const locale of request) {
        const phrase = store.get(domain)?.get(locale)?.get(key);
        if (phrase) return { phrase, domain, locale };
      }
    }
    return undefined;
  };

  /** Finds a phrase and records a fallback or a missing phrase. */
  const lookup = (id: PhraseIdData, request: readonly T[]): Found<T> | undefined => {
    const found = find(id, request);
    const text = PhraseId.format(id);
    if (!found) record('phrases.missing', text, request);
    else if (found.domain !== String(id.domain)) {
      record('phrases.fallback', text, request, PhraseId.format({ domain: found.domain, key: id.key }));
    }
    return found;
  };

  /**
   * A found phrase as rich text, with its embeds filled in. `visiting` holds the ids that are being rendered, so a
   * phrase that embeds itself ends there and keeps its placeholder.
   */
  const render = (
    found: Found<T>,
    request: readonly T[],
    selection: FormSelection,
    values: GetOptions['values'],
    visiting: ReadonlySet<string>,
  ): PhraseTextElement => {
    const { phrase, locale } = found;
    if (isTerm(phrase)) return { type: 'text', role: 'phrase', content: termText(phrase, locale, selection) };

    const requests = PhraseText.requests(phrase);
    if (requests.length === 0) return phrase;

    // Embeds come from the locale of this phrase first, then from the caller's request.
    const embedRequest = locales.request([locale, ...request]);
    const contents = new Map<string, PhraseTextElement>();
    for (const { key, uri, selector } of requests) {
      const id = PhraseId.parse(uri);
      if (!id) continue;
      const text = PhraseId.format(id);
      if (visiting.has(text)) continue;
      const inner = lookup(id, embedRequest);
      if (!inner) continue;
      const element = inline(
        render(inner, embedRequest, withCount(readSelector(selector), values), values, new Set([...visiting, text])),
      );
      contents.set(key, inner.locale === locale ? element : { ...element, lang: inner.locale });
    }
    return PhraseText.enrich(phrase, contents);
  };

  const get: Phrases<T>['get'] = (input, { locale, values, form } = {}) => {
    const id = PhraseId.from(input);
    if (!id) return undefined;
    const request = locales.request(typeof locale === 'string' ? [locale] : locale);
    const found = lookup(id, request);
    if (!found) return undefined;

    const { nonfinity, determiner, ...inflection } = form ?? {};
    const selection = withCount(
      { inflection, ...(nonfinity && { nonfinity }), count: false, determiner: determiner === true },
      values,
    );
    // The lang comes first, so that substitutes format numbers in the language of the phrase.
    const text = { ...render(found, request, selection, values, new Set([PhraseId.format(id)])), lang: found.locale };
    return values ? PhraseText.substitute(text, values) : text;
  };

  const has: Phrases<T>['has'] = (input, { locale } = {}) => {
    const id = PhraseId.from(input);
    return id !== undefined && find(id, locales.request(typeof locale === 'string' ? [locale] : locale)) !== undefined;
  };

  const add: Phrases<T>['add'] = (raw) => {
    const { catalogue, locale } = check(raw);
    addCatalogue(catalogue, locale);
  };

  /** The loads of each domain and locale, by `domain locale`. A failed load is removed, so it is tried again. */
  const loads = new Map<string, Promise<LoadOutcome>>();

  /** Loads one catalogue through the loader, as a child operation of `phrases.load`. */
  const loadOne = (domain: string, locale: T, parent: Logger, load: Loader<T>): Promise<LoadOutcome> => {
    const key = `${domain} ${locale}`;
    const running = loads.get(key);
    if (running) return running;

    const attempt = (async (): Promise<LoadOutcome> => {
      const op = parent.start('phrases.load-catalogue', { attributes: { domain, locale } });
      let raw: unknown;
      try {
        raw = await load(domain, locale);
      } catch (error) {
        op.fail(error);
        loads.delete(key);
        return { status: 'failed', error };
      }
      if (raw === undefined) {
        op.succeed({ found: false });
        return { status: 'missing' };
      }
      try {
        const checked = check(raw);
        if (checked.catalogue.domain !== domain || checked.locale !== locale) {
          throw new TypeError(
            `The loader returned the catalogue "${checked.catalogue.domain}" in "${checked.locale}" for "${domain}" in "${locale}".`,
          );
        }
        addCatalogue(checked.catalogue, checked.locale);
        op.succeed({ found: true, phrases: Object.keys(checked.catalogue.phrases).length });
        return { status: 'loaded' };
      } catch (error) {
        op.reject(error);
        loads.delete(key);
        return { status: 'failed', error };
      }
    })();
    loads.set(key, attempt);
    return attempt;
  };

  const load: Phrases<T>['load'] = async (domains, { locale } = {}) => {
    if (!loader) return { loaded: [], missing: [], failed: [] };
    const request = locales.request(typeof locale === 'string' ? [locale] : locale);
    const all = [...new Set(fallbackDomain === false ? domains : [...domains, fallbackDomain])];

    return logger.run('phrases.load', { attributes: { domains: all, locale: [...request] } }, async (op) => {
      const pairs = all.flatMap((domain) => request.map((tag) => ({ domain, locale: tag })));
      const outcomes = await Promise.all(pairs.map((pair) => loadOne(pair.domain, pair.locale, op, loader)));
      const report = {
        loaded: [] as Pair<T>[],
        missing: [] as Pair<T>[],
        failed: [] as (Pair<T> & { error: unknown })[],
      };
      outcomes.forEach((outcome, index) => {
        const pair = pairs[index] as Pair<T>;
        if (outcome.status === 'failed') report.failed.push({ ...pair, error: outcome.error });
        else report[outcome.status].push(pair);
      });
      op.succeed({ loaded: report.loaded.length, missing: report.missing.length, failed: report.failed.length });
      return report;
    });
  };

  for (const catalogue of options.catalogues ?? []) add(catalogue);

  return { get, has, add, load };
}

/** An embedded phrase that is a single paragraph becomes inline text, so it fits into the sentence around it. */
function inline(element: PhraseTextElement): PhraseTextElement {
  return element.type === 'text' && element.role === 'paragraph' ? { ...element, role: 'phrase' } : element;
}
