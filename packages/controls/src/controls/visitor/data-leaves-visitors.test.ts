import { ControlDataTypeKey, type Data, type Element } from '../../common'

import { Color } from '../color'
import { Group } from '../group'
import { List } from '../list'
import { Number } from '../number'
import { Shape } from '../shape'
import { Slot } from '../slot/testing'
import { TextInput } from '../text-input'

import {
  CollectDataLeavesVisitor,
  MapDataLeavesVisitor,
  type DataLeaf,
} from './data-leaves-visitors'

const cards = List({
  type: Group({
    props: {
      title: TextInput(),
      accent: Color(),
      size: Shape({ type: { width: Number(), height: Number() } }),
    },
  }),
})

const cardsData = [
  {
    id: 'card-1',
    value: {
      [ControlDataTypeKey]: 'group::v1',
      value: {
        title: 'Basic',
        accent: { swatchId: 'swatch-1', alpha: 1 },
        size: { width: 100 },
      },
    },
  },
  { id: 'card-2', value: { title: 'Pro' } },
]

const leafPathsAndData = (leaves: DataLeaf[]) =>
  leaves.map(({ path, data }) => ({ path, data }))

const collectLeaves = (data: Data) =>
  leafPathsAndData(cards.accept(new CollectDataLeavesVisitor(), data, []))

function mapLeaves(
  data: Data,
  mapLeaf: (leaf: DataLeaf) => Data,
  mapElement: (element: Element) => Element = (element) => element,
) {
  return cards.accept(
    new MapDataLeavesVisitor({ mapLeaf, mapElement }),
    data,
    [],
  )
}

describe('CollectDataLeavesVisitor', () => {
  test('collects every non-container value, whatever its control', () => {
    expect(collectLeaves(cardsData)).toEqual([
      { path: ['card-1', 'title'], data: 'Basic' },
      { path: ['card-1', 'accent'], data: { swatchId: 'swatch-1', alpha: 1 } },
      { path: ['card-1', 'size', 'width'], data: 100 },
      { path: ['card-2', 'title'], data: 'Pro' },
    ])
  })

  test('returns the definition of each leaf', () => {
    const [title] = cards.accept(new CollectDataLeavesVisitor(), cardsData, [])
    expect(title.definition.controlType).toBe(TextInput().controlType)
  })

  test('prefixes leaf paths with the given path', () => {
    const [title] = cards.accept(new CollectDataLeavesVisitor(), cardsData, [
      'cards',
    ])
    expect(title.path).toEqual(['cards', 'card-1', 'title'])
  })

  test('collects no leaves from missing data', () => {
    expect(collectLeaves(undefined)).toEqual([])
  })

  test('collects no leaves from slots, whose elements are walked as elements', () => {
    const slot = Slot()
    const data = {
      columns: [],
      elements: [{ key: 'a', type: 'box', props: {} }],
    }

    expect(slot.accept(new CollectDataLeavesVisitor(), data, [])).toEqual([])
  })
})

describe('MapDataLeavesVisitor', () => {
  test('replaces each leaf with the mapped value, keeping list ids and group markers', () => {
    const mapped = mapLeaves(cardsData, ({ path, data }) =>
      path.at(-1) === 'title' ? `${data}!` : data,
    )

    expect(mapped).toEqual([
      {
        id: 'card-1',
        value: {
          [ControlDataTypeKey]: 'group::v1',
          value: {
            title: 'Basic!',
            accent: { swatchId: 'swatch-1', alpha: 1 },
            size: { width: 100 },
          },
        },
      },
      { id: 'card-2', value: { title: 'Pro!' } },
    ])
  })

  test('passes each leaf the same path the collector reports', () => {
    const visitedPaths: DataLeaf['path'][] = []

    mapLeaves(cardsData, ({ path, data }) => {
      visitedPaths.push(path)
      return data
    })

    expect(visitedPaths).toEqual(
      collectLeaves(cardsData).map(({ path }) => path),
    )
  })

  test('leaves missing props missing instead of adding them', () => {
    const [, secondCard] = mapLeaves(
      cardsData,
      ({ data }) => data,
    ) as typeof cardsData
    expect(secondCard.value).toEqual({ title: 'Pro' })
  })

  test('maps slot elements with the element mapper', () => {
    const slot = Slot()
    const element = { key: 'a', type: 'box', props: {} }
    const renamed = { ...element, key: 'b' }

    const mapped = slot.accept(
      new MapDataLeavesVisitor({
        mapLeaf: ({ data }) => data,
        mapElement: () => renamed,
      }),
      { columns: [], elements: [element] },
      [],
    )

    expect(mapped).toEqual({ columns: [], elements: [renamed] })
  })
})
