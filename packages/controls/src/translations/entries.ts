import { ControlDataTypeKey, type Data } from '../common'

export type TranslatableEntryFormat = 'plain' | 'html'

/**
 * A single piece of translatable text.
 *
 * - `key` is a stable path to the text: `${elementKey}:${propName}`, followed by
 *   one `/`-separated segment per list item id, group or shape prop name, or
 *   rich-text block path. For example `${elementKey}:banners/${itemId}/text`.
 * - `format` is `plain` for text inputs and text areas, and `html` for rich-text
 *   blocks and HTML text.
 *
 * Translations of `html` entries must preserve the markup: tags, and the `key`
 * attributes on them, are used to merge the translated text back into place.
 */
export type TranslatableEntry = {
  key: string
  text: string
  format: TranslatableEntryFormat
}

/** Translated text by `TranslatableEntry` key. */
export type TranslatedEntries = Record<string, string>

export const TRANSLATABLE_ENTRY_KEY_SEPARATOR = '/'

export function translatableEntryKey(
  parentKey: string,
  segment: string,
): string {
  return `${parentKey}${TRANSLATABLE_ENTRY_KEY_SEPARATOR}${segment}`
}

export function translatablePropKey(
  elementKey: string,
  propName: string,
): string {
  return `${elementKey}:${propName}`
}

/** Text with only whitespace is not worth translating, so it never produces an entry. */
export function isTranslatableText(text: unknown): text is string {
  return typeof text === 'string' && text.trim() !== ''
}

export function translatableEntry(
  key: string,
  text: string | null | undefined,
  format: TranslatableEntryFormat,
): TranslatableEntry[] {
  return isTranslatableText(text) ? [{ key, text, format }] : []
}

export function lookupTranslatedEntry(
  translations: TranslatedEntries,
  key: string,
): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(translations, key)) return undefined
  const translation = translations[key]
  return typeof translation === 'string' ? translation : undefined
}

/**
 * Text controls store either a bare string or a versioned wrapper
 * (`{ value, '@@makeswift/type' }`). Returns the text in either case.
 */
export function textFromTextData(data: Data): string | undefined {
  if (typeof data === 'string') return data
  if (
    typeof data === 'object' &&
    data != null &&
    !Array.isArray(data) &&
    ControlDataTypeKey in data &&
    typeof data.value === 'string'
  ) {
    return data.value
  }
  return undefined
}

/**
 * Replaces the text of text control data, keeping the stored shape (a bare
 * string stays a string, a versioned wrapper keeps its type marker).
 */
export function replaceTextInTextData<D extends Data>(
  data: D,
  text: string,
): D {
  if (typeof data === 'string') return text as D
  if (textFromTextData(data) === undefined) return data
  return { ...(data as Record<string, Data>), value: text } as unknown as D
}

export function mergeTranslatedText<D extends Data>(
  data: D,
  key: string,
  translations: TranslatedEntries,
): D {
  if (!isTranslatableText(textFromTextData(data))) return data
  const translation = lookupTranslatedEntry(translations, key)
  return translation === undefined
    ? data
    : replaceTextInTextData(data, translation)
}
