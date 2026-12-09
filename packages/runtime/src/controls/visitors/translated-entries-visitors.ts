import {
  type Data,
  type DataType,
  type TranslatableEntry,
  MergeTranslatedEntriesVisitor,
  TranslatableEntriesVisitor,
  isTranslatableText,
  lookupTranslatedEntry,
  translatableEntryKey,
} from '@makeswift/controls'

import { RichTextV2Definition } from '../rich-text-v2'
import { RichTextTranslationDto } from '../rich-text-v2/translations/translations-core'
import { mergeRichTextV2TranslatedData } from './merge-translations-visitor'

function richTextBlocks(
  def: RichTextV2Definition,
  data: DataType<RichTextV2Definition>,
): RichTextTranslationDto {
  return def.getTranslatableData(data) as RichTextTranslationDto
}

/** Rich-text v2 emits one `html` entry per block, keyed by the block path. */
export class ReactTranslatableEntriesVisitor extends TranslatableEntriesVisitor {
  visitRichTextV2(
    def: RichTextV2Definition,
    data: DataType<RichTextV2Definition> | undefined,
    key: string,
  ): TranslatableEntry[] {
    if (data == null) return []

    return Object.entries(richTextBlocks(def, data)).flatMap(([blockPath, html]) =>
      isTranslatableText(html)
        ? [{ key: translatableEntryKey(key, blockPath), text: html, format: 'html' as const }]
        : [],
    )
  }
}

/**
 * Rich-text v2 merges each block independently: a block with no translation
 * keeps its source text.
 */
export class ReactMergeTranslatedEntriesVisitor extends MergeTranslatedEntriesVisitor {
  visitRichTextV2(
    def: RichTextV2Definition,
    data: DataType<RichTextV2Definition> | undefined,
    key: string,
  ): Data {
    if (data == null) return data

    const translatedBlocks: RichTextTranslationDto = {}

    for (const [blockPath, html] of Object.entries(richTextBlocks(def, data))) {
      if (!isTranslatableText(html)) continue
      const translation = lookupTranslatedEntry(
        this.ctx.translations,
        translatableEntryKey(key, blockPath),
      )
      if (translation !== undefined) translatedBlocks[blockPath] = translation
    }

    if (Object.keys(translatedBlocks).length === 0) return data

    return mergeRichTextV2TranslatedData(def, data, translatedBlocks)
  }
}
