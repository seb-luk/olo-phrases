import {
  Aspect,
  Casus,
  type Conjugation,
  type Declination,
  Genus,
  Modus,
  Nonfinity,
  Numerus,
  Person,
  Tempus,
  Voice,
  WordClass,
} from 'olo-locale/grammar';
import { dialect } from 'olo-rich-text/dialect';
import { z } from 'zod';
import { namePattern } from './phrase-id.js';
import { PhraseText, type PhraseTextElement } from './phrase-text.js';

/** A schema for the values of a category, such as `Casus`. */
const valuesOf = <T extends string>(category: Readonly<Record<string, T>>) =>
  z.enum(Object.values(category) as [T, ...T[]]);

/** A schema for an object whose keys are values of a category, each optional. */
const byCategory = <T extends string, S extends z.ZodType>(category: Readonly<Record<string, T>>, value: S) =>
  z.partialRecord(valuesOf(category), value);

const word = z.string().min(1);
const wordPart = z.union([word, z.array(word).min(1)]);
const wordForm = z.union([z.tuple([wordPart]), z.tuple([word, wordPart])]);
const words = z.array(word).min(1);

const declination: z.ZodType<Declination> = byCategory(Casus, byCategory(Numerus, byCategory(Genus, wordForm)));

const conjugation: z.ZodType<Conjugation> = z.strictObject({
  infinite: byCategory(Nonfinity, words).optional(),
  finite: byCategory(
    Voice,
    byCategory(
      Modus,
      byCategory(Tempus, byCategory(Aspect, byCategory(Person, byCategory(Numerus, byCategory(Genus, words))))),
    ),
  ).optional(),
});

/** The word classes that are declined. */
export const declinedClasses = [
  WordClass.substantivum,
  WordClass.adiectivum,
  WordClass.participium,
  WordClass.numerale,
  WordClass.determinativum,
  WordClass.pronomen,
] as const;

/** The word classes that are conjugated. */
export const conjugatedClasses = [WordClass.verbum] as const;

/** The word classes that aren't inflected. */
export const uninflectedClasses = [WordClass.adverbium, WordClass.adpositio, WordClass.coniunctio] as const;

const unmarked = z.string().min(1);

const TermSchema = z.discriminatedUnion('class', [
  z.strictObject({ text: unmarked, class: z.enum(declinedClasses), forms: declination.optional() }),
  z.strictObject({ text: unmarked, class: z.enum(conjugatedClasses), forms: conjugation.optional() }),
  z.strictObject({ text: unmarked, class: z.enum(uninflectedClasses) }),
]);

/** A term: a single word or noun phrase, with its word class and its forms. */
export type Term = Readonly<z.infer<typeof TermSchema>>;

/** A phrase in a catalogue after validation: rich text, or a term. */
export type Phrase = PhraseTextElement | Term;

/** A phrase in a catalogue before validation: a string in the Markdown dialect, rich text as JSON, or a term. */
export type PhraseSource = string | Readonly<Record<string, unknown>>;

const importDialect = PhraseText.importer(dialect);

/** Whether a value is meant as a term. Everything else is checked as rich text, so its errors make sense. */
const isTermSource = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && 'class' in value;

/** Passes the issues of a nested check on, with their paths, as issues of the phrase. */
const forward = (ctx: { issues: z.core.$ZodRawIssue[] }, issues: readonly z.core.$ZodIssue[], input: unknown) => {
  for (const { message, path } of issues) ctx.issues.push({ code: 'custom', message, path, input });
};

const PhraseSchema = z.unknown().transform((value, ctx): Phrase => {
  if (isTermSource(value)) {
    const term = TermSchema.safeParse(value);
    if (term.success) return term.data;
    forward(ctx, term.error.issues, value);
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

/** Whether a validated phrase is a term. */
export const isTerm = (phrase: Phrase): phrase is Term => 'class' in phrase;
