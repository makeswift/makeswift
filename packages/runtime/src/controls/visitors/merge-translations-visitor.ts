import { Data, DataType, MergeTranslationsVisitor } from '@makeswift/controls'

import { RichTextV2Definition } from '../rich-text-v2'
import { RichTextTranslationDto } from '../rich-text-v2/translations/translations-core'
import { withTranslatedBlocks } from '../rich-text-v2/translations/blocks'

export class ReactMergeTranslationsVisitor extends MergeTranslationsVisitor {
  visitRichTextV2(
    def: RichTextV2Definition,
    data: DataType<RichTextV2Definition> | undefined,
    translatedData: Data,
  ): Data {
    if (data == null || translatedData == null) return data

    return withTranslatedBlocks(def, data, translatedData as RichTextTranslationDto)
  }
}
