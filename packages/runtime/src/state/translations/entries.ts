import { type DataPath } from '@makeswift/controls'

import * as Documents from '../modules/read-only-documents'
import type { DescriptorsByComponentType } from '../modules/prop-controller-descriptors'
import {
  type ElementPropLeaf,
  getElementTreeLeaves,
  mapElementTreeLeaves,
} from '../ops/element-tree-leaves'
import {
  type TextSegment,
  type TranslatableText,
  type TranslatableTextFormat,
  translatableTextOf,
} from './translatable-text'

export type TranslatableEntryFormat = TranslatableTextFormat

export type TranslatableEntry = {
  key: string
  text: string
  format: TranslatableEntryFormat
}

export type TranslationsByEntryKey = Record<string, string>

// Element keys, prop names and list item ids are assumed to contain neither ':' nor '/'.
function entryKey(leaf: ElementPropLeaf, segmentPath: DataPath): string {
  return `${leaf.elementKey}:${[leaf.propName, ...leaf.path, ...segmentPath].join('/')}`
}

function isNonBlank({ text }: TextSegment): boolean {
  return text.trim() !== ''
}

function translatableSegments(leaf: ElementPropLeaf, translatable: TranslatableText) {
  return translatable.segments(leaf.definition, leaf.data).filter(isNonBlank)
}

export function getTranslatableEntries(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
): TranslatableEntry[] {
  return getElementTreeLeaves(descriptors, elementTree).flatMap(leaf => {
    const translatable = translatableTextOf(leaf.definition)
    if (translatable == null) return []

    return translatableSegments(leaf, translatable).map(segment => ({
      key: entryKey(leaf, segment.path),
      text: segment.text,
      format: translatable.format,
    }))
  })
}

export function mergeTranslatedEntries(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
  translations: TranslationsByEntryKey,
): Documents.Element {
  function translatedSegments(
    leaf: ElementPropLeaf,
    translatable: TranslatableText,
  ): TextSegment[] {
    return translatableSegments(leaf, translatable).flatMap(({ path }) => {
      const translation = translations[entryKey(leaf, path)]
      return typeof translation === 'string' ? [{ path, text: translation }] : []
    })
  }

  return mapElementTreeLeaves(descriptors, elementTree, leaf => {
    const translatable = translatableTextOf(leaf.definition)
    if (translatable == null) return leaf.data

    const translated = translatedSegments(leaf, translatable)
    if (translated.length === 0) return leaf.data

    return translatable.withTranslatedSegments(leaf.definition, leaf.data, translated)
  })
}
