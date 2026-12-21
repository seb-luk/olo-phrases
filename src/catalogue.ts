import { type WordData, WordSchema } from 'olo-locale/word';
import { dialect } from 'olo-rich-text/dialect';
import { z } from 'zod';
import { namePattern } from './phrase-id.js';
import { PhraseText, type PhraseTextElement } from './phrase-text.js';

/** A phrase in a catalogue after validation: rich text, or a term, which is a word from `olo-locale/word`. */
export type Phrase = PhraseTextElement | WordData;

/** A phrase in a catalogue before validation: a string in the Markdown dialect, rich text as JSON, or a word. */
export type PhraseSource = string | Readonly<Record<string, unknown>>;

const importDialect = PhraseText.importer(dialect);

/** Whether a value is meant as a word. Everything else is checked as rich text, so its errors make sense. */
const isTermSource = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && 'class' in value;

/** Passes the issues of a nested check on, with their paths, as issues of the phrase. */
const forward = (ctx: { issues: z.core.$ZodRawIssue[] }, issues: readonly z.core.$ZodIssue[], input: unknown) => {
  for (const { message, path } of issues) ctx.issues.push({ code: 'custom', message, path, input });
};

const PhraseSchema = z.unknown().transform((value, ctx): Phrase => {
  if (isTermSource(value)) {
    const word = WordSchema.safeParse(value);
    if (word.success) return word.data;
    forward(ctx, word.error.issues, value);
    return z.NEVER;
  }
  if (typeof value === 'string') {
    try {
      return importDialect(value);
    } catch (error) {
      if (!(error instanceof z.ZodError)) throw error;
      forward(ctx, error.issues, value);
      return z.NEVER;
    }
  }
  const text = PhraseText.schema.safeParse(value);
  if (text.success) return text.data;
  forward(ctx, text.error.issues, value);
  return z.NEVER;
});

const name = z.string().regex(namePattern, 'A name starts with a letter and has only letters, digits and "-".');

/**
 * The schema of a catalogue: the phrases of one domain in one locale. Phrases in the Markdown dialect become rich
 * text. The locale is only checked to be a string here: the store reads it with its locale definition.
 */
export const CatalogueSchema = z.strictObject({
  domain: name,
  locale: z.string().min(1),
  phrases: z.record(name, PhraseSchema),
});

/** A validated catalogue. */
export type Catalogue = Readonly<z.infer<typeof CatalogueSchema>>;

/** Whether a validated phrase is a term: a word with its word class and forms. */
export const isTerm = (phrase: Phrase): phrase is WordData => 'class' in phrase;
