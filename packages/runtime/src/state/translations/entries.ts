import {
  type MergeTranslatableDataContext,
  type MergeTranslatedEntriesContext,
  type TranslatableEntry,
  type TranslationsByEntryKey,
  mergeTranslatedText,
  textFromTextData,
  entriesForText,
  translatablePropKey,
} from '@makeswift/controls'
import {
  type GridPropControllerData,
  mergeGridPropControllerTranslatedData,
  Types as PropControllerTypes,
} from '@makeswift/prop-controllers'

import * as Documents from '../modules/read-only-documents'
import * as ElementTrees from '../modules/element-trees'
import type { DescriptorsByComponentType } from '../modules/prop-controller-descriptors'
import {
  ReactMergeTranslatedEntriesVisitor,
  ReactTranslatableEntriesVisitor,
} from '../../controls/visitors/translated-entries-visitors'
import { isLegacyDescriptor, type LegacyDescriptor } from '../../prop-controllers/descriptors'

export function getTranslatableEntries(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
): TranslatableEntry[] {
  const visitor = new ReactTranslatableEntriesVisitor()
  const entries: TranslatableEntry[] = []

  for (const element of ElementTrees.traverseElementTree(elementTree, descriptors)) {
    if (Documents.isElementReference(element)) continue

    const elementDescriptors = descriptors.get(element.type)
    if (elementDescriptors == null) continue

    for (const [propName, descriptor] of Object.entries(elementDescriptors)) {
      const data = element.props[propName]
      if (data == null) continue

      const key = translatablePropKey(element.key, propName)
      entries.push(
        ...(isLegacyDescriptor(descriptor)
          ? getLegacyTranslatableEntries(descriptor, data, key)
          : descriptor.accept(visitor, data, key)),
      )
    }
  }

  return entries
}

function getLegacyTranslatableEntries(
  descriptor: LegacyDescriptor,
  data: Documents.Data,
  key: string,
): TranslatableEntry[] {
  switch (descriptor.type) {
    case PropControllerTypes.TextInput:
    case PropControllerTypes.TextArea:
      return entriesForText(key, textFromTextData(data), 'plain')

    default:
      return []
  }
}

export function mergeTranslatedEntries(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
  translations: TranslationsByEntryKey,
): Documents.Element {
  const context: MergeTranslatedEntriesContext = {
    translations,
    mergeTranslatedEntries: mergeElement,
  }

  const legacyGridMergeContext: MergeTranslatableDataContext = {
    translatedData: {},
    mergeTranslatedData: mergeElement,
  }

  const visitor = new ReactMergeTranslatedEntriesVisitor(context)

  function mergeElement(element: Documents.Element): Documents.Element {
    if (Documents.isElementReference(element)) return element

    const elementDescriptors = descriptors.get(element.type)
    if (elementDescriptors == null) return element

    const props = { ...element.props }

    for (const [propName, descriptor] of Object.entries(elementDescriptors)) {
      const data = element.props[propName]
      if (data == null) continue

      const key = translatablePropKey(element.key, propName)
      props[propName] = isLegacyDescriptor(descriptor)
        ? mergeLegacyTranslatedEntries(descriptor, data, key)
        : descriptor.accept(visitor, data, key)
    }

    return { ...element, props }
  }

  function mergeLegacyTranslatedEntries(
    descriptor: LegacyDescriptor,
    data: Documents.Data,
    key: string,
  ): Documents.Data {
    switch (descriptor.type) {
      case PropControllerTypes.TextInput:
      case PropControllerTypes.TextArea:
        return mergeTranslatedText(data, key, translations)

      case PropControllerTypes.Grid:
        return mergeGridPropControllerTranslatedData(
          data as GridPropControllerData,
          legacyGridMergeContext,
        )

      default:
        return data
    }
  }

  return mergeElement(elementTree)
}
