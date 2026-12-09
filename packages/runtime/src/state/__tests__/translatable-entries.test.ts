import { Grid, TextInput as LegacyTextInput } from '@makeswift/prop-controllers'

import {
  Color,
  Group,
  List,
  RichText,
  Slot,
  TextArea,
  TextInput,
  unstable_HtmlText,
} from '../../controls'
import * as RichTextFixture from '../../controls/rich-text-v2/__tests__/fixtures/simple'
import { registerComponent } from '../actions/internal/read-only-actions'
import { ComponentIcon } from '../modules/components-meta'
import { getPropControllerDescriptors, type Element, type ElementData } from '../read-only-state'
import { getTranslatableContent } from '../translations/get'
import { mergeTranslatedContent } from '../translations/merge'
import { getTranslatableEntries, mergeTranslatedEntries } from '../translations/entries'
import { createReadOnlyTestStore } from './test-store'

const meta = { label: 'Test', icon: ComponentIcon.Cube, hidden: false }

function createDescriptors() {
  const store = createReadOnlyTestStore()

  const components = {
    box: { children: Slot() },
    label: { text: TextInput() },
    text: { text: RichText() },
    'html-text': { content: unstable_HtmlText() },
    banner: {
      banners: List({
        type: Group({
          props: {
            text: TextInput({ defaultValue: '20% off site wide' }),
            background_color: Color({ defaultValue: '#4a2c2a' }),
            text_color: Color({ defaultValue: '#ffffff' }),
          },
        }),
      }),
    },
    pricing: {
      cards: List({
        type: Group({
          props: { title: TextInput(), price: TextInput(), description: TextArea() },
        }),
      }),
    },
    table: {
      rows: List({ type: Group({ props: { cells: List({ type: Slot() }) } }) }),
    },
    'legacy-section': { title: LegacyTextInput(), grid: Grid() },
  }

  for (const [type, props] of Object.entries(components)) {
    store.dispatch(registerComponent(type, meta, props))
  }

  return getPropControllerDescriptors(store.getState())
}

const descriptors = createDescriptors()

const richTextBlocks = (data: unknown) =>
  RichText().getTranslatableData(data as any) as Record<string, string>
const sourceBlocks = richTextBlocks(RichTextFixture.sourceElementTree)
const translatedBlocks = richTextBlocks(RichTextFixture.targetElementTree)

const textInputData = (value: string) => ({ value, '@@makeswift/type': 'text-input::v1' })

const slot = (elements: ElementData[]) => ({
  columns: [{ deviceId: 'desktop', value: { count: 12, spans: [[12]] } }],
  elements,
})

const label = (key: string, value: string): ElementData => ({
  key,
  type: 'label',
  props: { text: textInputData(value) },
})

const bannerElement: ElementData = {
  key: '49dd815a-7ff3-4c51-8ea6-71be3283622c',
  type: 'banner',
  props: {
    banners: [
      {
        id: '9987d73d-90b9-4bbd-951c-26c59a3c5cf0',
        value: {
          value: { text: textInputData('20% off site wide') },
          '@@makeswift/type': 'group::v1',
        },
      },
    ],
  },
}

const bannerKey =
  '49dd815a-7ff3-4c51-8ea6-71be3283622c:banners/9987d73d-90b9-4bbd-951c-26c59a3c5cf0/text'

const pricingCard = (id: string, title: string, price: string, description: string) => ({
  id,
  value: {
    value: {
      title: textInputData(title),
      price: textInputData(price),
      description,
    },
    '@@makeswift/type': 'group::v1',
  },
})

const pricingElement: ElementData = {
  key: 'pricing',
  type: 'pricing',
  props: {
    cards: [
      pricingCard('basic', 'Basic', 'Free', 'For individuals'),
      pricingCard('pro', 'Pro', '$10', 'For teams'),
    ],
  },
}

const tableElement: ElementData = {
  key: 'table',
  type: 'table',
  props: {
    rows: [
      {
        id: 'row-1',
        value: {
          cells: [
            { id: 'cell-1', value: slot([label('cell-1-label', 'Name')]) },
            {
              id: 'cell-2',
              value: slot([
                {
                  key: 'cell-2-box',
                  type: 'box',
                  props: {
                    children: slot([
                      {
                        key: 'cell-2-text',
                        type: 'text',
                        props: { text: RichTextFixture.sourceElementTree },
                      },
                    ]),
                  },
                },
              ]),
            },
          ],
        },
      },
      {
        id: 'row-2',
        value: {
          cells: [
            { id: 'cell-3', value: slot([label('cell-3-label', 'Price')]) },
            { id: 'cell-4', value: slot([label('cell-4-label', '$10')]) },
          ],
        },
      },
    ],
  },
}

const root = (elements: ElementData[]): ElementData => ({
  key: 'root',
  type: 'box',
  props: { children: slot(elements) },
})

function entriesByKey(tree: Element) {
  return Object.fromEntries(
    getTranslatableEntries(descriptors, tree).map(({ key, text, format }) => [
      key,
      { text, format },
    ]),
  )
}

describe('getTranslatableEntries', () => {
  test('a list of groups yields one plain entry for the banner text', () => {
    expect(getTranslatableEntries(descriptors, bannerElement)).toEqual([
      { key: bannerKey, text: '20% off site wide', format: 'plain' },
    ])
  })

  test('empty and whitespace-only text yields no entries', () => {
    const tree = root([label('empty', ''), label('blank', '   '), label('set', 'Hello')])

    expect(getTranslatableEntries(descriptors, tree)).toEqual([
      { key: 'set:text', text: 'Hello', format: 'plain' },
    ])
  })

  test('text inputs stored as bare strings yield plain entries', () => {
    const tree: ElementData = { key: 'bare', type: 'label', props: { text: 'Bare string' } }

    expect(getTranslatableEntries(descriptors, tree)).toEqual([
      { key: 'bare:text', text: 'Bare string', format: 'plain' },
    ])
  })

  test('rich text yields one html entry per block', () => {
    const tree: ElementData = {
      key: 'rich',
      type: 'text',
      props: { text: RichTextFixture.sourceElementTree },
    }

    expect(getTranslatableEntries(descriptors, tree)).toEqual(
      Object.entries(sourceBlocks).map(([blockPath, html]) => ({
        key: `rich:text/${blockPath}`,
        text: html,
        format: 'html',
      })),
    )
  })

  test('html text yields an html entry', () => {
    const tree: ElementData = {
      key: 'html',
      type: 'html-text',
      props: { content: 'Hello <strong>world</strong>' },
    }

    expect(getTranslatableEntries(descriptors, tree)).toEqual([
      { key: 'html:content', text: 'Hello <strong>world</strong>', format: 'html' },
    ])
  })

  test('a table with slot cells yields one entry per cell text', () => {
    expect(entriesByKey(tableElement)).toEqual({
      'cell-1-label:text': { text: 'Name', format: 'plain' },
      ...Object.fromEntries(
        Object.entries(sourceBlocks).map(([blockPath, html]) => [
          `cell-2-text:text/${blockPath}`,
          { text: html, format: 'html' },
        ]),
      ),
      'cell-3-label:text': { text: 'Price', format: 'plain' },
      'cell-4-label:text': { text: '$10', format: 'plain' },
    })
  })

  test('legacy text props and elements nested in legacy grids yield plain entries', () => {
    const tree: ElementData = {
      key: 'legacy',
      type: 'legacy-section',
      props: {
        title: 'Legacy title',
        grid: slot([label('grid-label', 'In a grid')]),
      },
    }

    expect(getTranslatableEntries(descriptors, tree)).toEqual([
      { key: 'legacy:title', text: 'Legacy title', format: 'plain' },
      { key: 'grid-label:text', text: 'In a grid', format: 'plain' },
    ])
  })

  test('covers the same props as getTranslatableContent', () => {
    const tree = root([bannerElement, pricingElement, tableElement, label('plain', 'Plain')])

    const contentProps = Object.keys(getTranslatableContent(descriptors, tree))
    const entryProps = new Set(
      getTranslatableEntries(descriptors, tree).map(({ key }) => key.split('/')[0]),
    )

    // every prop with entries is a prop the nested API also reports
    expect([...entryProps].every(prop => contentProps.includes(prop))).toBe(true)
    // and every reported text prop with text has entries
    expect([...entryProps].sort()).toEqual(
      [
        bannerKey.split('/')[0],
        'pricing:cards',
        'cell-1-label:text',
        'cell-2-text:text',
        'cell-3-label:text',
        'cell-4-label:text',
        'plain:text',
      ].sort(),
    )
  })
})

describe('mergeTranslatedEntries', () => {
  test('merging the banner translation updates only that list item and keeps the stored shape', () => {
    const otherItem = {
      id: 'other',
      value: { value: { text: textInputData('Free shipping') }, '@@makeswift/type': 'group::v1' },
    }
    const tree: ElementData = {
      ...bannerElement,
      props: { banners: [...(bannerElement.props.banners as any[]), otherItem] },
    }

    const merged = mergeTranslatedEntries(descriptors, tree, {
      [bannerKey]: '20 % Rabatt auf alles',
    })

    expect(merged).toEqual({
      ...tree,
      props: {
        banners: [
          {
            id: '9987d73d-90b9-4bbd-951c-26c59a3c5cf0',
            value: {
              value: { text: textInputData('20 % Rabatt auf alles') },
              '@@makeswift/type': 'group::v1',
            },
          },
          otherItem,
        ],
      },
    })
  })

  test('list items merge independently, and a missing field keeps its source text', () => {
    const merged = mergeTranslatedEntries(descriptors, pricingElement, {
      'pricing:cards/basic/title': 'Grundlæggende',
      // 'pricing:cards/basic/price' is missing
      'pricing:cards/basic/description': 'Til enkeltpersoner',
      'pricing:cards/pro/title': 'Pro',
      'pricing:cards/pro/price': '75 kr.',
      'pricing:cards/pro/description': 'Til teams',
    })

    expect(merged).toEqual({
      ...pricingElement,
      props: {
        cards: [
          pricingCard('basic', 'Grundlæggende', 'Free', 'Til enkeltpersoner'),
          pricingCard('pro', 'Pro', '75 kr.', 'Til teams'),
        ],
      },
    })
  })

  test('merging translations updates every table cell (MSFT-12107)', () => {
    const translations = {
      'cell-1-label:text': 'Navn',
      'cell-3-label:text': 'Pris',
      'cell-4-label:text': '75 kr.',
      ...Object.fromEntries(
        Object.entries(RichTextFixture.translatedData).map(([blockPath, html]) => [
          `cell-2-text:text/${blockPath}`,
          html,
        ]),
      ),
    }

    const merged = mergeTranslatedEntries(descriptors, tableElement, translations)

    expect(entriesByKey(merged)).toEqual({
      'cell-1-label:text': { text: 'Navn', format: 'plain' },
      ...Object.fromEntries(
        Object.entries(translatedBlocks).map(([blockPath, html]) => [
          `cell-2-text:text/${blockPath}`,
          { text: html, format: 'html' },
        ]),
      ),
      'cell-3-label:text': { text: 'Pris', format: 'plain' },
      'cell-4-label:text': { text: '75 kr.', format: 'plain' },
    })

    const cell2Text = (merged as any).props.rows[0].value.cells[1].value.elements[0].props.children
      .elements[0].props.text
    expect(cell2Text).toEqual(RichTextFixture.targetElementTree)
  })

  test('the nested API does not reach table cells (the MSFT-12107 cause this replaces)', () => {
    const merged = mergeTranslatedContent(descriptors, tableElement, {
      'cell-1-label:text': textInputData('Navn'),
    })

    expect(merged).toEqual(tableElement)
  })

  test('rich-text blocks merge independently', () => {
    const tree: ElementData = {
      key: 'rich',
      type: 'text',
      props: { text: RichTextFixture.sourceElementTree },
    }
    const [firstBlock, ...otherBlocks] = Object.keys(sourceBlocks)

    const merged = mergeTranslatedEntries(descriptors, tree, {
      [`rich:text/${firstBlock}`]: 'Uno',
    })

    expect(entriesByKey(merged)).toEqual({
      [`rich:text/${firstBlock}`]: { text: 'Uno', format: 'html' },
      ...Object.fromEntries(
        otherBlocks.map(blockPath => [
          `rich:text/${blockPath}`,
          { text: sourceBlocks[blockPath], format: 'html' },
        ]),
      ),
    })
  })

  test('html text, bare strings, legacy text and legacy grids merge', () => {
    const tree = root([
      { key: 'html', type: 'html-text', props: { content: 'Hello <strong>world</strong>' } },
      { key: 'bare', type: 'label', props: { text: 'Bare string' } },
      {
        key: 'legacy',
        type: 'legacy-section',
        props: { title: 'Legacy title', grid: slot([label('grid-label', 'In a grid')]) },
      },
    ])

    const merged = mergeTranslatedEntries(descriptors, tree, {
      'html:content': 'Hola <strong>mundo</strong>',
      'bare:text': 'Cadena',
      'legacy:title': 'Título',
      'grid-label:text': 'En una cuadrícula',
    })

    expect(merged).toEqual(
      root([
        { key: 'html', type: 'html-text', props: { content: 'Hola <strong>mundo</strong>' } },
        { key: 'bare', type: 'label', props: { text: 'Cadena' } },
        {
          key: 'legacy',
          type: 'legacy-section',
          props: {
            title: 'Título',
            grid: slot([label('grid-label', 'En una cuadrícula')]),
          },
        },
      ]),
    )
  })

  test('no translations, unknown keys and elements without descriptors leave the tree unchanged', () => {
    const tree = root([
      bannerElement,
      pricingElement,
      tableElement,
      { key: 'unknown', type: 'unregistered', props: { text: textInputData('Untouched') } },
    ])

    expect(mergeTranslatedEntries(descriptors, tree, {})).toEqual(tree)
    expect(
      mergeTranslatedEntries(descriptors, tree, {
        'unknown:text': 'Changed',
        'missing:text': 'Changed',
        toString: 'Changed',
      }),
    ).toEqual(tree)
  })

  test('merging the extracted text back unchanged round-trips', () => {
    // rich-text merge normalizes the slate nodes, so compare a tree without rich text
    // exactly, and the table (which has rich text) by its entries
    const tree = root([bannerElement, pricingElement])
    const entries = getTranslatableEntries(descriptors, tree)

    const merged = mergeTranslatedEntries(
      descriptors,
      tree,
      Object.fromEntries(entries.map(({ key, text }) => [key, text])),
    )

    expect(merged).toEqual(tree)

    const tableEntries = getTranslatableEntries(descriptors, tableElement)
    const mergedTable = mergeTranslatedEntries(
      descriptors,
      tableElement,
      Object.fromEntries(tableEntries.map(({ key, text }) => [key, text])),
    )
    expect(getTranslatableEntries(descriptors, mergedTable)).toEqual(tableEntries)
  })
})
