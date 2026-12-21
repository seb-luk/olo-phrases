import {
  Aspect,
  Casus,
  Genus,
  type InflectionRequest,
  Modus,
  Nonfinity,
  Numerus,
  Person,
  Tempus,
  Voice,
} from 'olo-locale/grammar';
import type { WordRequest } from 'olo-locale/word';
import { defineRichText, type RichTextOf } from 'olo-rich-text';
import { PhraseId } from './phrase-id.js';

/** The categories whose values a selector can name, by the field of an inflection request. */
const categories = {
  casus: Casus,
  numerus: Numerus,
  genus: Genus,
  voice: Voice,
  modus: Modus,
  tempus: Tempus,
  aspect: Aspect,
  person: Person,
} as const;

/** A category value as a part: rich text allows only lowercase names with hyphens (`distributive-plural`). */
const toPart = (value: string): string => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** The selector part that takes the numerus from the value `count`. */
export const countPart = 'count';

/** The selector part that keeps the determiner of a noun, as in "des Inhalts". */
export const determinerPart = 'determiner';

/** Every part a selector can name, with what it means. */
const partMeanings = new Map<string, readonly [field: keyof InflectionRequest | 'nonfinity', value: string]>([
  ...Object.entries(categories).flatMap(([field, values]) =>
    Object.values(values).map((value) => [toPart(value), [field as keyof InflectionRequest, value]] as const),
  ),
  ...Object.values(Nonfinity).map((value) => [toPart(value), ['nonfinity', value]] as const),
]);

/**
 * The rich text of phrases. A link to another phrase is an `embed` placeholder with the phrase id as its `uri`, and
 * its `selector` names the form of a term: category values from `olo-locale/grammar`, `count` and `determiner`.
 *
 * @example
 * PhraseText.importer(dialect)('Der angeforderte [Inhalt](common_content){.embed} ist nicht verfügbar.');
 */
export const PhraseText = defineRichText({
  id: PhraseId,
  parts: [...partMeanings.keys(), countPart, determinerPart],
});

/** A validated rich text of phrases. */
export type PhraseTextElement = RichTextOf<typeof PhraseText>;

/** What a selector asks for. */
export interface FormSelection {
  /** The form of the term, without the count that the values give. The store adds the locale. */
  readonly request: Omit<WordRequest, 'locale'>;
  /** Whether the numerus follows the value `count`. */
  readonly count: boolean;
}

/** Reads the parts of a selector. Unknown parts can't occur, because the schema rejects them. */
export function readSelector(selector: readonly string[] = []): FormSelection {
  const inflection: Record<string, string> = {};
  let nonfinity: Nonfinity | undefined;
  for (const part of selector) {
    const meaning = partMeanings.get(part);
    if (meaning?.[0] === 'nonfinity') nonfinity = meaning[1] as Nonfinity;
    else if (meaning) inflection[meaning[0]] = meaning[1];
  }
  return {
    request: {
      ...(inflection as InflectionRequest),
      ...(nonfinity && { nonfinity }),
      determiner: selector.includes(determinerPart),
    },
    count: selector.includes(countPart),
  };
}
