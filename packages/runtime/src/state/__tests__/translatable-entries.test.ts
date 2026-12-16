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
import { htmlByBlockPath } from '../../controls/rich-text-v2/translations/blocks'
import { registerComponent } from '../actions/internal/read-only-actions'
import { ComponentIcon } from '../modules/components-meta'
import {
  getPropControllerDescriptors,
  type Data,
  type Element,
  type ElementData,
} from '../read-only-state'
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

const richTextBlocks = (data: unknown) => htmlByBlockPath(RichText(), data as any)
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

const translationsFromEntries = (tree: ElementData) =>
  Object.fromEntries(getTranslatableEntries(descriptors, tree).map(({ key, text }) => [key, text]))

const richTextElement = (key: string): ElementData => ({
  key,
  type: 'text',
  props: { text: RichTextFixture.sourceElementTree },
})

describe('getTranslatableEntries', () => {
  describe('entry keys', () => {
    test('keys a top-level prop as `elementKey:propName`', () => {
      expect(getTranslatableEntries(descriptors, label('title', 'Hello'))).toEqual([
        { key: 'title:text', text: 'Hello', format: 'plain' },
      ])
    })

    test('appends list item ids and group prop names to the key, separated by `/`', () => {
      expect(getTranslatableEntries(descriptors, bannerElement)).toEqual([
        { key: bannerKey, text: '20% off site wide', format: 'plain' },
      ])
    })

    test('appends rich-text block paths to the key', () => {
      expect(
        getTranslatableEntries(descriptors, richTextElement('rich')).map(({ key }) => key),
      ).toEqual(Object.keys(sourceBlocks).map(blockPath => `rich:text/${blockPath}`))
    })

    test('keys text in slots nested in list items by its own element, not by the slot prop', () => {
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
  })

  describe('entry formats', () => {
    test('text inputs yield plain entries, whether stored as a bare string or versioned', () => {
      const tree = root([
        { key: 'bare', type: 'label', props: { text: 'Bare string' } },
        label('versioned', 'Versioned'),
      ])

      expect(getTranslatableEntries(descriptors, tree)).toEqual([
        { key: 'bare:text', text: 'Bare string', format: 'plain' },
        { key: 'versioned:text', text: 'Versioned', format: 'plain' },
      ])
    })

    test('text areas yield plain entries', () => {
      expect(entriesByKey(pricingElement)['pricing:cards/basic/description']).toEqual({
        text: 'For individuals',
        format: 'plain',
      })
    })

    test('rich-text blocks yield html entries', () => {
      expect(getTranslatableEntries(descriptors, richTextElement('rich'))).toEqual(
        Object.entries(sourceBlocks).map(([blockPath, html]) => ({
          key: `rich:text/${blockPath}`,
          text: html,
          format: 'html',
        })),
      )
    })

    test('html text yields html entries', () => {
      const tree: ElementData = {
        key: 'html',
        type: 'html-text',
        props: { content: 'Hello <strong>world</strong>' },
      }

      expect(getTranslatableEntries(descriptors, tree)).toEqual([
        { key: 'html:content', text: 'Hello <strong>world</strong>', format: 'html' },
      ])
    })

    test('legacy text inputs yield plain entries, including in elements nested in legacy grids', () => {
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

    test('controls without text, such as colors, yield no entries', () => {
      const keys = getTranslatableEntries(descriptors, bannerElement).map(({ key }) => key)

      expect(keys.some(key => key.endsWith('_color'))).toBe(false)
    })
  })

  test('empty and whitespace-only text yields no entries', () => {
    const tree = root([label('empty', ''), label('blank', '   '), label('set', 'Hello')])

    expect(getTranslatableEntries(descriptors, tree)).toEqual([
      { key: 'set:text', text: 'Hello', format: 'plain' },
    ])
  })

  test('lists the props getTranslatableContent reports, except props whose text is in slot elements', () => {
    const tree = root([bannerElement, pricingElement, tableElement, label('plain', 'Plain')])

    const contentProps = Object.keys(getTranslatableContent(descriptors, tree)).sort()
    const entryProps = [
      ...new Set(getTranslatableEntries(descriptors, tree).map(({ key }) => key.split('/')[0])),
    ].sort()

    expect(entryProps).toEqual(contentProps.filter(prop => prop !== 'table:rows'))
  })
})

describe('mergeTranslatedEntries', () => {
  describe('text controls', () => {
    test('replaces versioned text and keeps the text and group type markers', () => {
      const merged = mergeTranslatedEntries(descriptors, bannerElement, {
        [bannerKey]: '20 % Rabatt auf alles',
      })

      expect(merged).toEqual({
        ...bannerElement,
        props: {
          banners: [
            {
              id: '9987d73d-90b9-4bbd-951c-26c59a3c5cf0',
              value: {
                value: { text: textInputData('20 % Rabatt auf alles') },
                '@@makeswift/type': 'group::v1',
              },
            },
          ],
        },
      })
    })

    test('replaces a bare string with a bare string', () => {
      const tree: ElementData = { key: 'bare', type: 'label', props: { text: 'Bare string' } }

      expect(mergeTranslatedEntries(descriptors, tree, { 'bare:text': 'Cadena' })).toEqual({
        ...tree,
        props: { text: 'Cadena' },
      })
    })

    test('replaces html text, legacy text, and text in elements nested in legacy grids', () => {
      const tree = root([
        { key: 'html', type: 'html-text', props: { content: 'Hello <strong>world</strong>' } },
        {
          key: 'legacy',
          type: 'legacy-section',
          props: { title: 'Legacy title', grid: slot([label('grid-label', 'In a grid')]) },
        },
      ])

      const merged = mergeTranslatedEntries(descriptors, tree, {
        'html:content': 'Hola <strong>mundo</strong>',
        'legacy:title': 'Título',
        'grid-label:text': 'En una cuadrícula',
      })

      expect(merged).toEqual(
        root([
          { key: 'html', type: 'html-text', props: { content: 'Hola <strong>mundo</strong>' } },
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

    test('does not replace blank source text', () => {
      const tree = root([label('blank', '   ')])

      expect(mergeTranslatedEntries(descriptors, tree, { 'blank:text': 'Translated' })).toEqual(
        tree,
      )
    })
  })

  describe('lists and groups', () => {
    test('merges each list item independently', () => {
      const otherItem = {
        id: 'other',
        value: {
          value: { text: textInputData('Free shipping') },
          '@@makeswift/type': 'group::v1',
        },
      }
      const tree: ElementData = {
        ...bannerElement,
        props: { banners: [...(bannerElement.props.banners as Data[]), otherItem] },
      }

      const merged = mergeTranslatedEntries(descriptors, tree, {
        [bannerKey]: '20 % Rabatt auf alles',
      }) as ElementData

      expect((merged.props.banners as Data[])[1]).toEqual(otherItem)
    })

    test('keeps the source text for a key missing from translations, and translates its siblings', () => {
      const translationsWithoutBasicPrice = {
        'pricing:cards/basic/title': 'Grundlæggende',
        'pricing:cards/basic/description': 'Til enkeltpersoner',
        'pricing:cards/pro/title': 'Pro',
        'pricing:cards/pro/price': '75 kr.',
        'pricing:cards/pro/description': 'Til teams',
      }

      const merged = mergeTranslatedEntries(
        descriptors,
        pricingElement,
        translationsWithoutBasicPrice,
      )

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
  })

  describe('slots', () => {
    const tableTranslations = {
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

    test('translates elements in slots nested in list items, though the list prop has no translations (MSFT-12107)', () => {
      const merged = mergeTranslatedEntries(descriptors, tableElement, tableTranslations)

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
    })

    test('mergeTranslatedContent leaves the same elements untranslated', () => {
      const merged = mergeTranslatedContent(descriptors, tableElement, {
        'cell-1-label:text': textInputData('Navn'),
      })

      expect(merged).toEqual(tableElement)
    })
  })

  describe('rich text', () => {
    test('merges each block independently', () => {
      const [firstBlock, ...otherBlocks] = Object.keys(sourceBlocks)

      const merged = mergeTranslatedEntries(descriptors, richTextElement('rich'), {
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

    test('keeps the inline markup of untranslated blocks when other blocks are translated', () => {
      const [markupBlock, markupHtml] = Object.entries(sourceBlocks).find(([, html]) =>
        html.includes('<code key='),
      )!
      const plainBlock = Object.keys(sourceBlocks).find(blockPath => blockPath !== markupBlock)!

      const merged = mergeTranslatedEntries(descriptors, richTextElement('rich'), {
        [`rich:text/${plainBlock}`]: 'Uno',
      })

      expect(entriesByKey(merged)[`rich:text/${markupBlock}`]).toEqual({
        text: markupHtml,
        format: 'html',
      })
    })

    test('restores inline markup from translations that keep its tags and key attributes', () => {
      const [blockPath, html] = Object.entries(sourceBlocks).find(([, html]) =>
        html.includes('<code key='),
      )!
      const translatedHtml = html.replace(/Two/g, 'Dos')

      const merged = mergeTranslatedEntries(descriptors, richTextElement('rich'), {
        [`rich:text/${blockPath}`]: translatedHtml,
      })

      expect(entriesByKey(merged)[`rich:text/${blockPath}`]).toEqual({
        text: translatedHtml,
        format: 'html',
      })
    })
  })

  describe('keys and elements without a match', () => {
    const tree = root([bannerElement, pricingElement, tableElement])

    test('leaves the tree unchanged when there are no translations', () => {
      expect(mergeTranslatedEntries(descriptors, tree, {})).toEqual(tree)
    })

    test('ignores keys that match no entry', () => {
      expect(mergeTranslatedEntries(descriptors, tree, { 'missing:text': 'Changed' })).toEqual(tree)
    })

    test('ignores translations that are not strings', () => {
      const tree = label('title', 'Source')
      const translations = { 'title:text': 42 } as unknown as Record<string, string>

      expect(mergeTranslatedEntries(descriptors, tree, translations)).toEqual(tree)
    })

    test('keeps elements whose type has no descriptors unchanged', () => {
      const unregistered: ElementData = {
        key: 'unknown',
        type: 'unregistered',
        props: { text: textInputData('Untouched') },
      }

      expect(
        mergeTranslatedEntries(descriptors, unregistered, { 'unknown:text': 'Changed' }),
      ).toEqual(unregistered)
    })
  })

  describe('round trip', () => {
    test('merging the extracted text back leaves a tree without rich text unchanged', () => {
      const tree = root([bannerElement, pricingElement])

      expect(mergeTranslatedEntries(descriptors, tree, translationsFromEntries(tree))).toEqual(tree)
    })

    test('merging the extracted text back yields the same entries for a tree with rich text', () => {
      const merged = mergeTranslatedEntries(
        descriptors,
        tableElement,
        translationsFromEntries(tableElement),
      )

      expect(getTranslatableEntries(descriptors, merged)).toEqual(
        getTranslatableEntries(descriptors, tableElement),
      )
    })
  })
})
