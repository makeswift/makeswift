import { ControlDataTypeKey, type Data } from '../common'

export type TranslatableEntryFormat = 'plain' | 'html'

export type TranslatableEntry = {
  key: string
  text: string
  format: TranslatableEntryFormat
}

export type TranslationsByEntryKey = Record<string, string>

export const TRANSLATABLE_ENTRY_KEY_SEPARATOR = '/'

export function translatablePropKey(
  elementKey: string,
  propName: string,
): string {
  return `${elementKey}:${propName}`
}

export function nestedEntryKey(parentKey: string, segment: string): string {
  return `${parentKey}${TRANSLATABLE_ENTRY_KEY_SEPARATOR}${segment}`
}

export function isNonBlankText(text: unknown): text is string {
  return typeof text === 'string' && text.trim() !== ''
}

export function entriesForText(
  key: string,
  text: string | null | undefined,
  format: TranslatableEntryFormat,
): TranslatableEntry[] {
  return isNonBlankText(text) ? [{ key, text, format }] : []
}

export function translationForKey(
  translations: TranslationsByEntryKey,
  key: string,
): string | undefined {
  const translation = translations[key]
  return typeof translation === 'string' ? translation : undefined
}

type VersionedTextData = { [ControlDataTypeKey]: string; value: string }

function isVersionedTextData(data: Data): data is VersionedTextData {
  return (
    typeof data === 'object' &&
    data != null &&
    !Array.isArray(data) &&
    ControlDataTypeKey in data &&
    typeof data.value === 'string'
  )
}

export function textFromTextData(data: Data): string | undefined {
  if (typeof data === 'string') return data
  if (isVersionedTextData(data)) return data.value
  return undefined
}

export function withReplacedText(data: Data, text: string): Data {
  if (typeof data === 'string') return text
  if (isVersionedTextData(data)) return { ...data, value: text }
  return data
}

export function mergeTranslatedText(
  data: Data,
  key: string,
  translations: TranslationsByEntryKey,
): Data {
  if (!isNonBlankText(textFromTextData(data))) return data
  const translation = translationForKey(translations, key)
  return translation === undefined ? data : withReplacedText(data, translation)
}
