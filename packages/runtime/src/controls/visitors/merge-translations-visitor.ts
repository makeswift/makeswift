import { Data, DataType, MergeTranslationsVisitor } from '@makeswift/controls'

import { RichTextV2Definition } from '../rich-text-v2'
import { RichTextTranslationDto } from '../rich-text-v2/translations/translations-core'
import { mergeTranslatedNodes } from '../rich-text-v2/translations/merge-translations'

export function mergeRichTextV2TranslatedData(
  def: RichTextV2Definition,
  data: DataType<RichTextV2Definition>,
  translatedData: RichTextTranslationDto,
): Data {
  const { descendants, ...rest } = RichTextV2Definition.normalizeData(data)

  return {
    ...rest,
    descendants: mergeTranslatedNodes(descendants, translatedData, def.plugins),
  }
}

export class ReactMergeTranslationsVisitor extends MergeTranslationsVisitor {
  visitRichTextV2(
    def: RichTextV2Definition,
    data: DataType<RichTextV2Definition> | undefined,
    translatedData: Data,
  ): Data {
    if (data == null || translatedData == null) return data

    return mergeRichTextV2TranslatedData(def, data, translatedData as RichTextTranslationDto)
  }
}
