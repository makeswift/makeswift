import {
  type Data,
  type DataType,
  type TranslatableEntry,
  type TranslationsByEntryKey,
  MergeTranslatedEntriesVisitor,
  TranslatableEntriesVisitor,
  entriesForText,
  isNonBlankText,
  nestedEntryKey,
  translationForKey,
} from '@makeswift/controls'

import { RichTextV2Definition } from '../rich-text-v2'
import { RichTextTranslationDto } from '../rich-text-v2/translations/translations-core'
import { mergeRichTextV2TranslatedData } from './merge-translations-visitor'

function htmlByBlockPath(
  def: RichTextV2Definition,
  data: DataType<RichTextV2Definition>,
): RichTextTranslationDto {
  return def.getTranslatableData(data) as RichTextTranslationDto
}

function translatedHtmlByBlockPath(
  sourceHtmlByBlockPath: RichTextTranslationDto,
  key: string,
  translations: TranslationsByEntryKey,
): RichTextTranslationDto {
  const translatedBlocks: RichTextTranslationDto = {}

  for (const [blockPath, sourceHtml] of Object.entries(sourceHtmlByBlockPath)) {
    if (!isNonBlankText(sourceHtml)) continue
    const translation = translationForKey(translations, nestedEntryKey(key, blockPath))
    if (translation !== undefined) translatedBlocks[blockPath] = translation
  }

  return translatedBlocks
}

export class ReactTranslatableEntriesVisitor extends TranslatableEntriesVisitor {
  visitRichTextV2(
    def: RichTextV2Definition,
    data: DataType<RichTextV2Definition> | undefined,
    key: string,
  ): TranslatableEntry[] {
    if (data == null) return []

    return Object.entries(htmlByBlockPath(def, data)).flatMap(([blockPath, html]) =>
      entriesForText(nestedEntryKey(key, blockPath), html, 'html'),
    )
  }
}

export class ReactMergeTranslatedEntriesVisitor extends MergeTranslatedEntriesVisitor {
  visitRichTextV2(
    def: RichTextV2Definition,
    data: DataType<RichTextV2Definition> | undefined,
    key: string,
  ): Data {
    if (data == null) return data

    const translatedBlocks = translatedHtmlByBlockPath(
      htmlByBlockPath(def, data),
      key,
      this.ctx.translations,
    )

    if (Object.keys(translatedBlocks).length === 0) return data

    return mergeRichTextV2TranslatedData(def, data, translatedBlocks)
  }
}
