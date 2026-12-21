# olo-phrases

Localised phrases and terms as rich text. An app keeps its interface texts and the texts of its messages here, in several languages, and gets them back in the best locale that a request accepts, with embedded terms in the grammatical form that the sentence needs.

> [!NOTE]
> This repository is a public distribution mirror of `olo-phrases`. Core development takes place in a private monorepo; commits here correspond to tagged releases and verified syncs.

- **Locale fallbacks** from the app's [`olo-locale`](https://github.com/seb-luk/olo-locale) definition
- **Phrases built from phrases:** a message embeds a term, a `Word` of `olo-locale/word`, in the form the sentence needs, chosen from the forms of its word class
- **Plurals:** a count chooses the singular or the plural of an embedded term
- **Loading on demand** through a loader of the app, in the browser or on the server
- **Rich text** from [`olo-rich-text`](https://github.com/seb-luk/olo-rich-text), written in its Markdown dialect, exported to HTML, Markdown or plain text

```sh
npm install olo-phrases zod
```

`zod` is a peer dependency, so the app and all packages share one instance.

## Quick start

```ts
import { defineLocales, oloteoLocales } from 'olo-locale';
import { createPhrases, PhraseText } from 'olo-phrases';
import { plain } from 'olo-rich-text/plain';

class AppLocale extends defineLocales(oloteoLocales) {}

const phrases = createPhrases({
  locales: AppLocale,
  catalogues: [
    {
      domain: 'common',
      locale: 'de-DE',
      phrases: {
        notFound: 'Der angeforderte [Inhalt](common_content){.embed} ist nicht verfügbar.',
        missingTitle: 'Der Titel des [Inhalts](common_content){.embed selector="genitiv"} fehlt.',
        content: { unmarked: ['Inhalt'], class: 'substantivum', genus: ['masculinum'] },
      },
    },
  ],
});

const toText = PhraseText.exporter(plain);
const text = phrases.get('common_notFound', { locale: 'de-CH' });
toText(text!); // 'Der angeforderte Inhalt ist nicht verfügbar.'
text?.lang; // 'de-DE', the locale it was found in

toText(phrases.get('common_missingTitle', { locale: 'de-DE' })!); // 'Der Titel des Inhalts fehlt.'
```

`content` is a word, not a string, because `missingTitle` asks for its genitive. The rules of `olo-locale` build "Inhalts" from the word and its genus. A term that is only ever embedded in its basic form can be a string.

## Phrases and catalogues

A phrase has an id of a **domain** and a **key**, joined by `_`: `common_notFound`. Domains are free names that group phrases that are loaded together. Domains and keys start with a letter and have only letters, digits and `-`.

A **catalogue** holds the phrases of one domain in one locale, as plain JSON:

```jsonc
{
  "domain": "common",
  "locale": "de-DE",
  "phrases": {
    "badPayload": "[Teil]{key=part} des [Inhalts](common_content){.embed selector=\"genitiv\"} entspricht nicht den Vorgaben.",
    "content": { "unmarked": ["Inhalt"], "class": "substantivum", "genus": ["masculinum"] },
    "tree": {
      "unmarked": ["Baum"],
      "class": "substantivum",
      "genus": ["masculinum"],
      "declination": { "nominativ": { "plural": { "masculinum": ["die", "Bäume"] } } }
    }
  }
}
```

A phrase is one of these:

- **A string in the Markdown dialect** of `olo-rich-text`. The syntax is in its [dialect reference](https://github.com/seb-luk/olo-rich-text/blob/main/docs/reference/dialect.md).
- **Rich text as JSON.**
- **A term:** a word from [`olo-locale/word`](https://github.com/seb-luk/olo-locale#words), with the fields of the old `Word`: its `unmarked` form in parts, its word class in `class`, its genders in `genus`, and its `declination` or `conjugation`. It may give its `locale`, which has to be the locale of the catalogue, or the catalogue is rejected. The word class decides how it is inflected:

  | `class` | Forms |
  | --- | --- |
  | `substantivum` | Built by the rules of the language from `unmarked` and the first `genus`, for German and English. An irregular plural, such as "Bäume", goes into `declination.nominativ.plural`. |
  | `adiectivum`, `participium`, `numerale`, `determinativum`, `pronomen` | `declination`, a `Declination` from `olo-locale/grammar` |
  | `verbum` | `conjugation`, a `Conjugation` from `olo-locale/grammar` |
  | `adverbium`, `adpositio`, `coniunctio` | none |

  A noun's `declination` replaces the cells that the rules get wrong, such as the weak "des Menschen". A noun without a `genus` uses its `declination` as it is.

`CatalogueSchema` checks a catalogue and reports every error with its path. `z.toJSONSchema(CatalogueSchema, { io: 'input' })` gives a JSON Schema for editors that checks the domain, the locale and the names of the phrases. The phrases themselves are checked when the catalogue is added.

## Reading phrases

```ts
phrases.get('common_notFound', { locale: 'de-CH' });
phrases.get('contentManagement_badPayload', { locale: ['de-CH', 'en-GB'], values: { part: 'Der Titel' } });
phrases.get('common_content', { locale: 'de-DE', form: { casus: 'genitiv', determiner: true } }); // "des Inhalts"
phrases.has('common_notFound', { locale: 'de-CH' }); // true
```

`get` returns the phrase as rich text with its `lang`, or `undefined`:

1. **The locale** is a tag or a list of tags. The app's definition turns it into a request with its fallbacks, which always ends with the default locale. The phrase comes from the first locale of the request that has it.
2. **The fallback domain.** If no locale has the phrase in its own domain, the same key is looked up in `common`. Set `fallbackDomain` to another domain, or to `false`.
3. **Embeds** are filled in. An embedded phrase comes from the locale of the phrase around it first, so a text doesn't mix `de-DE` and `de-CH`, then from the request.
4. **Forms.** The `selector` of an embed names the form of a term with the values of `olo-locale/grammar`: `genitiv`, `dativ plural`, `third plural` for a verb, `particip` for a participle. Without a form that fits, the term's unmarked text is used. A noun comes without its determiner, unless the selector has `determiner`.
5. **Values** fill the substitutes, such as `[Teil]{key=part}`. Numbers are formatted in the language of the phrase.
6. **Counts.** An embed with the part `count` takes its numerus from the value `count`: `[n]{key=count} [Inhalte](common_content){.embed selector="count"} gespeichert.` gives "1 Inhalt gespeichert." and "3 Inhalte gespeichert.".

A phrase that can't be found is recorded as the event `phrases.missing`, and the use of the fallback domain as `phrases.fallback`, once per id and locale, if the store has a logger from [`olo-logger`](https://github.com/seb-luk/olo-logger).

## Loading catalogues

```ts
const phrases = createPhrases({
  locales: AppLocale,
  load: async (domain, locale) => {
    const response = await fetch(`/phrases/${domain}/${locale}.json`);
    return response.ok ? response.json() : undefined;
  },
  logger,
});

const report = await phrases.load(['search'], { locale: 'de-CH' });
// { loaded: [{ domain: 'search', locale: 'de-DE' }, …], missing: [...], failed: [] }
```

- `load` asks the loader for each domain, and the fallback domain, in every locale of the request. `get` stays synchronous and sees what is loaded.
- Each domain and locale is loaded once. `undefined` from the loader means there is no such catalogue.
- **`load` never throws.** A loader that throws, or a catalogue that isn't valid, is reported in `failed`, logged with its cause, and tried again by the next `load`.
- `add(catalogue)` adds a catalogue directly. A catalogue added later replaces phrases with the same key and keeps the others. `add` and `createPhrases` throw for an invalid catalogue or an unsupported locale.

## The preset

`oloteoPhrases` holds the message texts and terms of the old Oloteo apps in `en-GB` and `de-DE`, in the domains `common`, `contentManagement`, `frontend` and `search`:

```ts
createPhrases({ locales: AppLocale, catalogues: [...oloteoPhrases, ...myCatalogues] });
```

## API

| Export | What it is |
| --- | --- |
| `createPhrases(options)` | Creates a store with `get`, `has`, `add` and `load` |
| `PhrasesOptions`, `Phrases`, `GetOptions`, `Loader`, `LoadReport`, `PhraseValue` | The types of the store. `form` of `GetOptions` is a `WordRequest` of `olo-locale/word`, without its `locale`. |
| `PhraseId`, `PhraseIdData` | The id class, from `defineId` of `olo-id` |
| `PhraseText`, `PhraseTextElement` | The rich-text definition of phrases, for exporters and types |
| `CatalogueSchema`, `Catalogue`, `Phrase`, `PhraseSource`, `isTerm` | The schema of a catalogue and its types. A term is a `WordData` of `olo-locale/word`. |
| `oloteoPhrases`, `CatalogueSource` | The preset |

## Moving from 0.1 to 0.2

A term is a `Word` of `olo-locale/word` now, with the fields of the old `Word` of the Oloteo libraries:

| 0.1 | 0.2 |
| --- | --- |
| `{ text: 'Inhalt', class: 'substantivum', forms: { … } }` | `{ unmarked: ['Inhalt'], class: 'substantivum', genus: ['masculinum'] }`. The rules build the forms of the noun. |
| `forms` of a noun or another declined word | `declination`, only for the cells that the rules get wrong, or for words without rules |
| `forms` of a verb | `conjugation` |
| `Term` | `WordData` from `olo-locale/word` |
| `FormRequest` | `WordRequest` from `olo-locale/word`, which also takes the options of gender-inclusive forms |
| No locale on a term | `locale`, optional, and it has to match the catalogue |

## Moving from the old library

| 0.x of Oloteo | 0.1 |
| --- | --- |
| `new OloPhrases({ assetDirectory })` and `import()` | `createPhrases({ locales, catalogues, load })` |
| `PhraseType` `term`, `message`, `code` | One kind of phrase. A term has a word class and forms. |
| `PhraseDomain` enum | Free domain names |
| `PhraseRequest`, `PhraseMapRequest` | `PhraseId` with domain and key; the locale is an option of `get` |
| `[-PH (reference: request) -]` | `[Anfrage](common_request){.embed}` |
| `[-PH (reference: part, dynamic) -]` | `[part]{key=part}` |
| The default phrase "term" | `undefined`, and the event `phrases.missing` |
| `MessageProvider` | `olo-message` |

## License

MIT
