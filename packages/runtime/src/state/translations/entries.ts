import {
  type MergeTranslatableDataContext,
  type MergeTranslatedEntriesContext,
  type TranslatableEntry,
  type TranslatedEntries,
  mergeTranslatedText,
  textFromTextData,
  translatableEntry,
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

/**
 * Lists every piece of translatable text in an element tree as a flat entry
 * with a stable key and a format (`plain` or `html`).
 *
 * Elements nested in slots are listed too, under their own element keys.
 */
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
      return translatableEntry(key, textFromTextData(data), 'plain')

    default:
      return []
  }
}

/**
 * Merges translations, keyed by `TranslatableEntry` key, into an element tree.
 *
 * Every element is visited, including elements nested in slots of list and
 * group items. A key missing from `translations` keeps its source text without
 * affecting other entries, and keys that match no entry are ignored. Elements
 * whose type has no descriptors are kept as they are.
 */
export function mergeTranslatedEntries(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
  translations: TranslatedEntries,
): Documents.Element {
  const context: MergeTranslatedEntriesContext = {
    translations,
    mergeTranslatedEntries: mergeElement,
  }

  // legacy Grid data reaches its child elements through this context
  const legacyContext: MergeTranslatableDataContext = {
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
        return mergeGridPropControllerTranslatedData(data as GridPropControllerData, legacyContext)

      default:
        return data
    }
  }

  return mergeElement(elementTree)
}
