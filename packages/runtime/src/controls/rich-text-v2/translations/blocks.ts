import { type Data, type DataType } from '@makeswift/controls'

import { RichTextV2Definition } from '../rich-text-v2'
import { getTranslatableData } from './get-translations'
import { mergeTranslatedNodes } from './merge-translations'
import { type RichTextTranslationDto } from './translations-core'

export function htmlByBlockPath(
  definition: RichTextV2Definition,
  data: DataType<RichTextV2Definition>,
): RichTextTranslationDto {
  return getTranslatableData(RichTextV2Definition.dataToNodes(data), definition.plugins)
}

export function withTranslatedBlocks(
  definition: RichTextV2Definition,
  data: DataType<RichTextV2Definition>,
  translatedHtmlByBlockPath: RichTextTranslationDto,
): Data {
  const { descendants, ...rest } = RichTextV2Definition.normalizeData(data)

  return {
    ...rest,
    descendants: mergeTranslatedNodes(descendants, translatedHtmlByBlockPath, definition.plugins),
  }
}
