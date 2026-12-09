/** @jsxRuntime classic */
/** @jsx jsx */

import {
  jsx,
  Editor,
  Anchor,
  Cursor,
  Focus,
  Fragment,
  ListItem,
  ListItemChild,
  Ordered,
  Paragraph,
  Unordered,
  Text,
} from '../../test-helpers'

const MULTI_LINE_TEXT = [
  'First paragraph of the pasted text.',
  '',
  '',
  'Second paragraph after two empty lines.',
  'Third paragraph on the next line.',
].join('\n')

function plainText(text: string): DataTransfer {
  const getData = (type: string) => (type === 'text/plain' ? text : '')
  return { getData } as unknown as DataTransfer
}

describe('Paste', () => {
  describe('text/plain', () => {
    it('Multi-line text pasted at the end of a bullet should return each line as a bullet', () => {
      const editor = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>
                a<Cursor />
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )

      const result = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>aFirst paragraph of the pasted text.</Text>
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text />
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text />
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text>Second paragraph after two empty lines.</Text>
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text>
                Third paragraph on the next line.
                <Cursor />
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )

      editor.insertData(plainText(MULTI_LINE_TEXT))

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })

    it('Multi-line text pasted in the middle of a list-item should split the item at the cursor', () => {
      const editor = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>
                a<Cursor />b
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )

      const result = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>aone</Text>
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text>
                two
                <Cursor />b
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )

      editor.insertData(plainText('one\ntwo'))

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })

    it('Multi-line text pasted in a numbered item should keep the list numbered', () => {
      const editor = Editor(
        <Ordered>
          <ListItem>
            <ListItemChild>
              <Text>
                a<Cursor />
              </Text>
            </ListItemChild>
          </ListItem>
        </Ordered>,
      )

      const result = Editor(
        <Ordered>
          <ListItem>
            <ListItemChild>
              <Text>aone</Text>
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text>
                two
                <Cursor />
              </Text>
            </ListItemChild>
          </ListItem>
        </Ordered>,
      )

      editor.insertData(plainText('one\ntwo'))

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })

    it('Multi-line text pasted in a nested item should keep new items at the nested level', () => {
      const editor = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>parent</Text>
            </ListItemChild>
            <Unordered>
              <ListItem>
                <ListItemChild>
                  <Text>
                    child
                    <Cursor />
                  </Text>
                </ListItemChild>
              </ListItem>
            </Unordered>
          </ListItem>
        </Unordered>,
      )

      const result = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>parent</Text>
            </ListItemChild>
            <Unordered>
              <ListItem>
                <ListItemChild>
                  <Text>childone</Text>
                </ListItemChild>
              </ListItem>
              <ListItem>
                <ListItemChild>
                  <Text>
                    two
                    <Cursor />
                  </Text>
                </ListItemChild>
              </ListItem>
            </Unordered>
          </ListItem>
        </Unordered>,
      )

      editor.insertData(plainText('one\ntwo'))

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })

    it('Multi-line text replaces a selection in an item', () => {
      const editor = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>
                a<Anchor />
                bc
                <Focus />d
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )

      const result = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>aone</Text>
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text>
                two
                <Cursor />d
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )

      editor.insertData(plainText('one\ntwo'))

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })

    it('Multi-line text pasted in a paragraph should return each line as a paragraph node', () => {
      const editor = Editor(
        <Paragraph>
          <Text>
            a<Cursor />
          </Text>
        </Paragraph>,
      )

      const result = Editor(
        <Fragment>
          <Paragraph>
            <Text>aone</Text>
          </Paragraph>
          <Paragraph>
            <Text>
              two
              <Cursor />
            </Text>
          </Paragraph>
        </Fragment>,
      )

      editor.insertData(plainText('one\ntwo'))

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })
  })

  describe('fragment', () => {
    it('P8: WHEN a fragment with root-level list-item-child nodes is pasted in a paragraph THEN each line becomes a paragraph', () => {
      const editor = Editor(
        <Paragraph>
          <Text>
            a<Cursor />
          </Text>
        </Paragraph>,
      )

      const fragment = Editor(
        <Fragment>
          <ListItemChild>
            <Text>one</Text>
          </ListItemChild>
          <ListItemChild>
            <Text />
          </ListItemChild>
          <ListItemChild>
            <Text>two</Text>
          </ListItemChild>
        </Fragment>,
      ).children

      const result = Editor(
        <Fragment>
          <Paragraph>
            <Text>aone</Text>
          </Paragraph>
          <Paragraph>
            <Text />
          </Paragraph>
          <Paragraph>
            <Text>
              two
              <Cursor />
            </Text>
          </Paragraph>
        </Fragment>,
      )

      editor.insertFragment(fragment)

      expect(editor.children).toEqual(result.children)
      expect(editor.selection).toEqual(result.selection)
    })
  })
})
