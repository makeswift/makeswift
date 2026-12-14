/** @jsxRuntime classic */
/** @jsx jsx */

import {
  jsx,
  Editor,
  ListItem,
  ListItemChild,
  Paragraph,
  Unordered,
  Text,
  Fragment,
} from '../../test-helpers'
import { Editor as SlateEditor } from 'slate'

describe('Normalization', () => {
  it('WHEN listitem contains a paragraph THEN setNode to ListItemChild', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <Paragraph>
            <Text>test</Text>
          </Paragraph>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>test</Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN list contains spare Text element THEN normalization removes it', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>test</Text>
          </ListItemChild>
        </ListItem>
        <Text></Text>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>test</Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN non list root blocks contain other root block THEN normalization unwraps them', () => {
    const editor = Editor(
      <Paragraph>
        <Paragraph>
          <Text>abc</Text>
        </Paragraph>
        <Paragraph>
          <Text>xyz</Text>
        </Paragraph>
        <Paragraph>
          <Text>lmnop</Text>
        </Paragraph>
      </Paragraph>,
    )
    const result = Editor(
      <Fragment>
        <Paragraph>
          <Text>abc</Text>
        </Paragraph>
        <Paragraph>
          <Text>xyz</Text>
        </Paragraph>
        <Paragraph>
          <Text>lmnop</Text>
        </Paragraph>
      </Fragment>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN ListItemChild is at root level THEN normalization sets it to Paragraph', () => {
    const editor = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <ListItemChild>
          <Text>b</Text>
        </ListItemChild>
      </Fragment>,
    )
    const result = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <Paragraph>
          <Text>b</Text>
        </Paragraph>
      </Fragment>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN ListItemChild is inside a list without a ListItem THEN it is wrapped in a ListItem', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>a</Text>
          </ListItemChild>
        </ListItem>
        <ListItemChild>
          <Text>b</Text>
        </ListItemChild>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>a</Text>
          </ListItemChild>
        </ListItem>
        <ListItem>
          <ListItemChild>
            <Text>b</Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN ListItem is not inside a list THEN normalization wraps it in an unordered list', () => {
    const editor = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <ListItem>
          <ListItemChild>
            <Text>b</Text>
          </ListItemChild>
        </ListItem>
        <ListItem>
          <ListItemChild>
            <Text>c</Text>
          </ListItemChild>
        </ListItem>
      </Fragment>,
    )
    const result = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>b</Text>
            </ListItemChild>
          </ListItem>
          <ListItem>
            <ListItemChild>
              <Text>c</Text>
            </ListItemChild>
          </ListItem>
        </Unordered>
      </Fragment>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has extra ListItemChild THEN each one moves into its own ListItem', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>a</Text>
          </ListItemChild>
          <ListItemChild>
            <Text></Text>
          </ListItemChild>
          <ListItemChild>
            <Text>b</Text>
          </ListItemChild>
          <ListItemChild>
            <Text>c</Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>a</Text>
          </ListItemChild>
        </ListItem>
        <ListItem>
          <ListItemChild>
            <Text></Text>
          </ListItemChild>
        </ListItem>
        <ListItem>
          <ListItemChild>
            <Text>b</Text>
          </ListItemChild>
        </ListItem>
        <ListItem>
          <ListItemChild>
            <Text>c</Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has a valid nested list THEN normalization leaves it unchanged', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>parent</Text>
          </ListItemChild>
          <Unordered>
            <ListItem>
              <ListItemChild>
                <Text>a</Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text></Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text>b</Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text>c</Text>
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
                <Text>a</Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text></Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text>b</Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text>c</Text>
              </ListItemChild>
            </ListItem>
          </Unordered>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN nested listitem has extra ListItemChild THEN each one moves into its own ListItem', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>parent</Text>
          </ListItemChild>
          <Unordered>
            <ListItem>
              <ListItemChild>
                <Text>a</Text>
              </ListItemChild>
              <ListItemChild>
                <Text></Text>
              </ListItemChild>
              <ListItemChild>
                <Text>b</Text>
              </ListItemChild>
              <ListItemChild>
                <Text>c</Text>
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
                <Text>a</Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text></Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text>b</Text>
              </ListItemChild>
            </ListItem>
            <ListItem>
              <ListItemChild>
                <Text>c</Text>
              </ListItemChild>
            </ListItem>
          </Unordered>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })
})
