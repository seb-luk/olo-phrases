import { defineId, type IdData } from 'olo-id';

/**
 * The id of a phrase: its domain and its key, joined by `_`.
 *
 * @example
 * PhraseId.format({ domain: 'common', key: 'notFound' }); // 'common_notFound'
 * PhraseId.parse('contentManagement_badPayload'); // { domain: 'contentManagement', key: 'badPayload' }
 */
export class PhraseId extends defineId({ keys: [['domain', 'key']], separator: '_' }) {}

/** The plain data of a phrase id. */
export type PhraseIdData = IdData<typeof PhraseId>;

/** A domain or a key: a letter, then letters, digits and `-`. Without `_`, an id never needs percent-encoding. */
export const namePattern = /^[A-Za-z][A-Za-z0-9-]*$/;
