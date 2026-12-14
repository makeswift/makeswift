import {
  CollectDataLeavesVisitor,
  MapDataLeavesVisitor,
  type Data,
  type DataPath,
} from '@makeswift/controls'
import {
  type GridPropControllerData,
  mapGridPropControllerElements,
  Types as PropControllerTypes,
} from '@makeswift/prop-controllers'

import * as Documents from '../modules/read-only-documents'
import * as ElementTrees from '../modules/element-trees'
import type { DescriptorsByComponentType } from '../modules/prop-controller-descriptors'
import {
  type Descriptor,
  type LegacyDescriptor,
  isLegacyDescriptor,
} from '../../prop-controllers/descriptors'

type PropLeaf = {
  definition: Descriptor
  data: Data
  path: DataPath
}

export type ElementPropLeaf = PropLeaf & {
  elementKey: string
  propName: string
}

const collectDataLeaves = new CollectDataLeavesVisitor()

function isLegacyElementContainer(descriptor: LegacyDescriptor): boolean {
  return descriptor.type === PropControllerTypes.Grid
}

function propLeaves(descriptor: Descriptor, data: Data): PropLeaf[] {
  if (!isLegacyDescriptor(descriptor)) return descriptor.accept(collectDataLeaves, data, [])
  if (isLegacyElementContainer(descriptor)) return []
  return [{ definition: descriptor, data, path: [] }]
}

export function getElementTreeLeaves(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
): ElementPropLeaf[] {
  const leaves: ElementPropLeaf[] = []

  for (const element of ElementTrees.traverseElementTree(elementTree, descriptors)) {
    if (Documents.isElementReference(element)) continue

    const elementDescriptors = descriptors.get(element.type)
    if (elementDescriptors == null) continue

    for (const [propName, descriptor] of Object.entries(elementDescriptors)) {
      const data = element.props[propName]
      if (data == null) continue

      for (const leaf of propLeaves(descriptor, data)) {
        leaves.push({ ...leaf, elementKey: element.key, propName })
      }
    }
  }

  return leaves
}

export function mapElementTreeLeaves(
  descriptors: DescriptorsByComponentType,
  elementTree: Documents.Element,
  mapLeaf: (leaf: ElementPropLeaf) => Data,
): Documents.Element {
  function mapProp(
    element: Documents.ElementData,
    propName: string,
    descriptor: Descriptor,
    data: Data,
  ): Data {
    const mapPropLeaf = (leaf: PropLeaf) => mapLeaf({ ...leaf, elementKey: element.key, propName })

    if (!isLegacyDescriptor(descriptor)) {
      return descriptor.accept(
        new MapDataLeavesVisitor({ mapLeaf: mapPropLeaf, mapElement }),
        data,
        [],
      )
    }

    if (isLegacyElementContainer(descriptor)) {
      return mapGridPropControllerElements(data as GridPropControllerData, mapElement)
    }

    return mapPropLeaf({ definition: descriptor, data, path: [] })
  }

  function mapElement(element: Documents.Element): Documents.Element {
    if (Documents.isElementReference(element)) return element

    const elementDescriptors = descriptors.get(element.type)
    if (elementDescriptors == null) return element

    const props = { ...element.props }

    for (const [propName, descriptor] of Object.entries(elementDescriptors)) {
      const data = element.props[propName]
      if (data == null) continue
      props[propName] = mapProp(element, propName, descriptor, data)
    }

    return { ...element, props }
  }

  return mapElement(elementTree)
}
