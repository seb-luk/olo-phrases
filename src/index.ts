/**
 * Localised phrases and terms as rich text.
 *
 * The design is in `architecture.md`.
 */

export {
  type Catalogue,
  CatalogueSchema,
  isTerm,
  type Phrase,
  type PhraseSource,
  type Term,
} from './catalogue.js';
export { PhraseId, type PhraseIdData } from './phrase-id.js';
export { PhraseText, type PhraseTextElement } from './phrase-text.js';
export {
  createPhrases,
  type FormRequest,
  type GetOptions,
  type Loader,
  type LoadReport,
  type Phrases,
  type PhrasesOptions,
  type PhraseValue,
} from './phrases.js';
export { type CatalogueSource, oloteoPhrases } from './presets.js';
