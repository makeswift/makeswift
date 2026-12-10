import { Grid, TextInput as LegacyTextInput } from '@makeswift/prop-controllers'

import { Color, Group, List, Slot, TextInput } from '../../controls'
import { registerComponent } from '../actions/internal/read-only-actions'
import { ComponentIcon } from '../modules/components-meta'
import { getPropControllerDescriptors, type Element, type ElementData } from '../read-only-state'
import { getElementTreeLeaves, mapElementTreeLeaves } from '../ops/element-tree-leaves'
import { isLegacyDescriptor } from '../../prop-controllers/descriptors'
import { createReadOnlyTestStore } from './test-store'

const meta = { label: 'Test', icon: ComponentIcon.Cube, hidden: false }

function createDescriptors() {
  const store = createReadOnlyTestStore()

  const components = {
    box: { children: Slot() },
    swatch: { color: Color() },
    cards: {
      items: List({ type: Group({ props: { title: TextInput(), accent: Color() } }) }),
    },
    'legacy-section': { title: LegacyTextInput(), grid: Grid() },
  }

  for (const [type, props] of Object.entries(components)) {
    store.dispatch(registerComponent(type, meta, props))
  }

  return getPropControllerDescriptors(store.getState())
}

const descriptors = createDescriptors()

const columns = [{ deviceId: 'desktop', value: { count: 12, spans: [[12]] } }]

const swatch = (key: string, swatchId: string): ElementData => ({
  key,
  type: 'swatch',
  props: { color: { swatchId, alpha: 1 } },
})

const tree: ElementData = {
  key: 'root',
  type: 'box',
  props: {
    children: {
      columns,
      elements: [
        {
          key: 'cards',
          type: 'cards',
          props: {
            items: [
              { id: 'item-1', value: { title: 'Hello', accent: { swatchId: 'a', alpha: 1 } } },
            ],
          },
        },
        {
          key: 'legacy',
          type: 'legacy-section',
          props: { title: 'Legacy', grid: { columns, elements: [swatch('in-grid', 'b')] } },
        },
        { key: 'global', type: 'reference', value: 'global-element-id' },
        { key: 'unknown', type: 'unregistered', props: { anything: 'kept' } },
      ],
    },
  },
}

const leafAddresses = (root: Element) =>
  getElementTreeLeaves(descriptors, root).map(({ elementKey, propName, path, data }) => ({
    elementKey,
    propName,
    path,
    data,
  }))

describe('getElementTreeLeaves', () => {
  test('addresses each leaf by element key, prop name and path, including elements in slots and legacy grids', () => {
    expect(leafAddresses(tree)).toEqual([
      { elementKey: 'cards', propName: 'items', path: ['item-1', 'title'], data: 'Hello' },
      {
        elementKey: 'cards',
        propName: 'items',
        path: ['item-1', 'accent'],
        data: { swatchId: 'a', alpha: 1 },
      },
      { elementKey: 'legacy', propName: 'title', path: [], data: 'Legacy' },
      { elementKey: 'in-grid', propName: 'color', path: [], data: { swatchId: 'b', alpha: 1 } },
    ])
  })
})

describe('mapElementTreeLeaves', () => {
  const replaceSwatchIds = (replacements: Record<string, string>) =>
    mapElementTreeLeaves(descriptors, tree, ({ definition, data }) => {
      const isColor =
        !isLegacyDescriptor(definition) && definition.controlType === Color().controlType
      if (!isColor) return data

      const color = data as { swatchId: string; alpha: number }
      return { ...color, swatchId: replacements[color.swatchId] ?? color.swatchId }
    })

  test('replaces leaves in every element, including elements in slots and legacy grids', () => {
    const mapped = replaceSwatchIds({ a: 'a2', b: 'b2' })

    expect(leafAddresses(mapped).map(({ data }) => data)).toEqual([
      'Hello',
      { swatchId: 'a2', alpha: 1 },
      'Legacy',
      { swatchId: 'b2', alpha: 1 },
    ])
  })

  test('leaves the tree unchanged when every leaf maps to itself', () => {
    expect(mapElementTreeLeaves(descriptors, tree, ({ data }) => data)).toEqual(tree)
  })

  test('keeps element references and elements without descriptors unchanged', () => {
    const mapped = replaceSwatchIds({ a: 'a2' }) as typeof tree
    const [, , reference, unknown] = (mapped.props.children as { elements: ElementData[] }).elements

    expect(reference).toEqual({ key: 'global', type: 'reference', value: 'global-element-id' })
    expect(unknown).toEqual({ key: 'unknown', type: 'unregistered', props: { anything: 'kept' } })
  })
})
