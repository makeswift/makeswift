import {
  ControlDataTypeKey,
  TextAreaDefinition,
  TextInputDefinition,
  unstable_HtmlTextDefinition,
  type Data,
  type DataPath,
  type DataType,
} from '@makeswift/controls'
import { Types as PropControllerTypes } from '@makeswift/prop-controllers'

import { RichTextV2Definition } from '../../controls/rich-text-v2'
import {
  htmlByBlockPath,
  withTranslatedBlocks,
} from '../../controls/rich-text-v2/translations/blocks'
import { type Descriptor, isLegacyDescriptor } from '../../prop-controllers/descriptors'

export type TranslatableTextFormat = 'plain' | 'html'

export type TextSegment = { path: DataPath; text: string }

export type TranslatableText = {
  format: TranslatableTextFormat
  segments(definition: Descriptor, data: Data): TextSegment[]
  withTranslatedSegments(definition: Descriptor, data: Data, translated: TextSegment[]): Data
}

type VersionedText = { [ControlDataTypeKey]: string; value: string }

function isVersionedText(data: Data): data is VersionedText {
  return (
    typeof data === 'object' &&
    data != null &&
    !Array.isArray(data) &&
    ControlDataTypeKey in data &&
    typeof data.value === 'string'
  )
}

function textOf(data: Data): string | undefined {
  if (typeof data === 'string') return data
  return isVersionedText(data) ? data.value : undefined
}

function withText(data: Data, text: string): Data {
  if (typeof data === 'string') return text
  return isVersionedText(data) ? { ...data, value: text } : data
}

function singleTextOfFormat(format: TranslatableTextFormat): TranslatableText {
  return {
    format,
    segments(_definition, data) {
      const text = textOf(data)
      return text === undefined ? [] : [{ path: [], text }]
    },
    withTranslatedSegments(_definition, data, [translated]) {
      return withText(data, translated.text)
    },
  }
}

const richTextBlocks: TranslatableText = {
  format: 'html',
  segments(definition, data) {
    return Object.entries(
      htmlByBlockPath(definition as RichTextV2Definition, data as DataType<RichTextV2Definition>),
    ).map(([blockPath, html]) => ({
      path: [blockPath],
      text: html,
    }))
  },
  withTranslatedSegments(definition, data, translated) {
    const translatedHtmlByBlockPath = Object.fromEntries(
      translated.map(({ path: [blockPath], text }) => [blockPath, text]),
    )

    return withTranslatedBlocks(
      definition as RichTextV2Definition,
      data as DataType<RichTextV2Definition>,
      translatedHtmlByBlockPath,
    )
  },
}

const plainText = singleTextOfFormat('plain')
const htmlText = singleTextOfFormat('html')

export function translatableTextOf(definition: Descriptor): TranslatableText | null {
  if (isLegacyDescriptor(definition)) {
    switch (definition.type) {
      case PropControllerTypes.TextInput:
      case PropControllerTypes.TextArea:
        return plainText

      default:
        return null
    }
  }

  if (definition instanceof RichTextV2Definition) return richTextBlocks

  switch (definition.controlType) {
    case TextInputDefinition.type:
    case TextAreaDefinition.type:
      return plainText

    case unstable_HtmlTextDefinition.type:
      return htmlText

    default:
      return null
  }
}
