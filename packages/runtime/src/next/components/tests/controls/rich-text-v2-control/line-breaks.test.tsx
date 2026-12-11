/** @jest-environment jsdom */
import { Slate } from '@makeswift/controls'

import { RichText } from '../../../../../controls'
import { type RichTextDataV2, type RichTextV2Mode } from '../../../../../controls/rich-text-v2'

import { testPageControlPropRendering } from '../page-control-prop-rendering'
import { value as linkParagraphs, cacheData } from './fixtures'

const { BlockType, InlineType } = Slate

const richText = (descendants: Slate.Descendant[]): RichTextDataV2 => ({
  type: 'makeswift::controls::rich-text-v2',
  version: 2,
  descendants,
  key: 'line-breaks-test',
})

// Tag name of the parent of each `<br>`, in document order
const brParents = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('br'), br => br.parentElement?.tagName)

async function expectBrParents(
  value: RichTextDataV2 | undefined,
  expected: string[],
  mode: RichTextV2Mode = RichText.Mode.Block,
) {
  await testPageControlPropRendering(RichText({ mode }), {
    value,
    cacheData: cacheData(),
    action: async element => {
      expect(brParents(element)).toEqual(expected)

      // A `<br>` only ends an element that has no visible text
      Array.from(element.querySelectorAll('br'), br =>
        expect(br.parentElement?.textContent?.replace(/\uFEFF/g, '')).toBe(''),
      )
    },
  })
}

// Text of each `<p>`, with zero-width characters removed
const paragraphTexts = (element: HTMLElement) =>
  Array.from(element.querySelectorAll('p'), p => p.textContent?.replace(/\uFEFF/g, ''))

async function expectParagraphTexts(value: RichTextDataV2, expected: string[]) {
  await testPageControlPropRendering(RichText(), {
    value,
    cacheData: cacheData(),
    action: async element => {
      expect(paragraphTexts(element)).toEqual(expected)
    },
  })
}

describe('read-only text: zero-width line break for empty blocks', () => {
  test('each empty root-level list-item-child ends with a <br>', async () => {
    await expectBrParents(
      richText([
        { type: BlockType.ListItemChild, children: [{ text: 'First' }] },
        { type: BlockType.ListItemChild, children: [{ text: '' }] },
        { type: BlockType.ListItemChild, children: [{ text: '' }] },
        { type: BlockType.ListItemChild, children: [{ text: 'Second' }] },
      ]),
      ['SPAN', 'SPAN'],
    )
  })

  test('an empty list-item-child among siblings in one list-item ends with a <br>', async () => {
    await expectBrParents(
      richText([
        {
          type: BlockType.UnorderedList,
          children: [
            {
              type: BlockType.ListItem,
              children: [
                { type: BlockType.ListItemChild, children: [{ text: 'First' }] },
                { type: BlockType.ListItemChild, children: [{ text: '' }] },
                { type: BlockType.ListItemChild, children: [{ text: 'Second' }] },
              ],
            },
          ],
        },
      ]),
      ['SPAN'],
    )
  })

  test('an empty item in a valid list gets a <br> in its list-item-child only', async () => {
    await expectBrParents(
      richText([
        {
          type: BlockType.OrderedList,
          children: [
            {
              type: BlockType.ListItem,
              children: [{ type: BlockType.ListItemChild, children: [{ text: 'A' }] }],
            },
            {
              type: BlockType.ListItem,
              children: [{ type: BlockType.ListItemChild, children: [{ text: '' }] }],
            },
            {
              type: BlockType.ListItem,
              children: [{ type: BlockType.ListItemChild, children: [{ text: 'C' }] }],
            },
          ],
        },
      ]),
      ['SPAN'],
    )
  })

  test.each([
    [BlockType.Paragraph, 'P'],
    [BlockType.Heading1, 'H1'],
    [BlockType.Heading6, 'H6'],
    [BlockType.BlockQuote, 'BLOCKQUOTE'],
  ] as const)('an empty %s block between text ends with a <br>', async (type, tagName) => {
    await expectBrParents(
      richText([
        { type: BlockType.Paragraph, children: [{ text: 'One' }] },
        { type, children: [{ text: '' }] },
        { type: BlockType.Paragraph, children: [{ text: 'Two' }] },
      ]),
      [tagName],
    )
  })

  test('a value with only empty paragraphs gets one <br> per paragraph block', async () => {
    await expectBrParents(
      richText([
        { type: BlockType.Paragraph, children: [{ text: '' }] },
        { type: BlockType.Paragraph, children: [{ text: '' }] },
      ]),
      ['P', 'P'],
    )
  })

  test.each([InlineType.Link, InlineType.Code, InlineType.SuperScript, InlineType.SubScript])(
    'an empty %s inside an empty paragraph gets no <br>; the paragraph does',
    async type => {
      await expectBrParents(
        // The first paragraph has text, so the value does not render the prefill "Write some text..."
        richText([
          { type: BlockType.Paragraph, children: [{ text: 'One' }] },
          {
            type: BlockType.Paragraph,
            children: [{ text: '' }, { type, children: [{ text: '' }] }, { text: '' }],
          },
        ]),
        ['P'],
      )
    },
  )

  test.each([InlineType.Link, InlineType.Code, InlineType.SuperScript, InlineType.SubScript])(
    'an empty %s inside an empty list-item-child gets no <br>; the list-item-child does',
    async type => {
      await expectBrParents(
        // The first list-item-child has text, so the value does not render the prefill
        richText([
          { type: BlockType.ListItemChild, children: [{ text: 'One' }] },
          {
            type: BlockType.ListItemChild,
            children: [{ text: '' }, { type, children: [{ text: '' }] }, { text: '' }],
          },
        ]),
        ['SPAN'],
      )
    },
  )

  test('paragraphs with links and empty text around them get no <br>', async () => {
    await expectBrParents(linkParagraphs, [])
  })

  test.each([RichText.Mode.Inline, RichText.Mode.Block])(
    'an empty %s value shows the placeholder with no <br>',
    async mode => {
      await expectBrParents(undefined, [], mode)
    },
  )

  test('inline mode text gets no <br>', async () => {
    await expectBrParents(
      richText([{ type: BlockType.Default, children: [{ text: 'Hello' }] }]),
      [],
      RichText.Mode.Inline,
    )
  })
})

describe('read-only text: trailing newline at the end of a block', () => {
  test('a block whose last text ends with a newline gets one extra newline', async () => {
    await expectParagraphTexts(
      richText([
        { type: BlockType.Paragraph, children: [{ text: 'A\n' }] },
        { type: BlockType.Paragraph, children: [{ text: 'B' }] },
      ]),
      ['A\n\n', 'B'],
    )
  })

  test('a newline inside the text gets no extra newline', async () => {
    await expectParagraphTexts(
      richText([{ type: BlockType.Paragraph, children: [{ text: 'A\nB' }] }]),
      ['A\nB'],
    )
  })

  test.each([InlineType.Link, InlineType.Code, InlineType.SuperScript, InlineType.SubScript])(
    'a newline at the end of a %s that is not the last child gets no extra newline',
    async type => {
      await expectParagraphTexts(
        richText([
          {
            type: BlockType.Paragraph,
            children: [{ text: 'A' }, { type, children: [{ text: 'B\n' }] }, { text: '' }],
          },
        ]),
        ['AB\n'],
      )
    },
  )
})
