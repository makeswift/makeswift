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
  Cursor,
} from '../../test-helpers'
import { Editor as SlateEditor, Transforms } from 'slate'
import { Slate } from '@makeswift/controls'

const item = (text: string) => (
  <ListItem>
    <ListItemChild>
      <Text>{text}</Text>
    </ListItemChild>
  </ListItem>
)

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
            <Text>c</Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        {item('a')}
        {item('')}
        {item('c')}
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN listitem has ListItemChild after nested list THEN nested list stays with first ListItemChild', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>a</Text>
          </ListItemChild>
          <Unordered>{item('nested')}</Unordered>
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
          <Unordered>{item('nested')}</Unordered>
        </ListItem>
        {item('c')}
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN ListItemChild is split (multi-line paste) THEN each part gets its own ListItem', () => {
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
        {item('a')}
        <ListItem>
          <ListItemChild>
            <Text>
              <Cursor />b
            </Text>
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )

    Transforms.splitNodes(editor, { always: true })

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

  it('WHEN list has no ListItem THEN normalization sets it to Paragraph', () => {
    const editor = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <Unordered>
          <Text>b</Text>
        </Unordered>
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

  it('WHEN ListItem is at root level THEN normalization wraps it in a list', () => {
    const editor = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        {item('b')}
        {item('c')}
      </Fragment>,
    )
    const result = Editor(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <Unordered>
          {item('b')}
          {item('c')}
        </Unordered>
      </Fragment>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN ListItemChild contains ListItems THEN they become siblings in the list', () => {
    const editor = Editor(
      <Unordered>
        {item('a')}
        <ListItem>
          <ListItemChild>
            {item('b')}
            {item('c')}
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        {item('a')}
        {item('b')}
        {item('c')}
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN ListItem contains ListItem THEN the inner one is lifted into the list', () => {
    const editor = Editor(
      <Unordered>
        {item('a')}
        <ListItem>{item('b')}</ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        {item('a')}
        {item('b')}
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  describe('WHEN a list fragment is pasted (insertFragment)', () => {
    const fragment = () =>
      (
        Editor(
          <Unordered>
            {item('x')}
            {item('')}
            {item('y')}
          </Unordered>,
        ) as SlateEditor
      ).children

    it('into an empty nested ListItem THEN the items join the nested list', () => {
      const editor = Editor(
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>a</Text>
            </ListItemChild>
            <Unordered>
              <ListItem>
                <ListItemChild>
                  <Text>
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
              <Text>a</Text>
            </ListItemChild>
            <Unordered>
              {item('x')}
              {item('')}
              {item('y')}
            </Unordered>
          </ListItem>
        </Unordered>,
      )

      editor.insertFragment(fragment())

      expect(editor.children).toEqual(result.children)
    })

    it('into an empty top-level ListItem THEN the items join the list', () => {
      const editor = Editor(
        <Unordered>
          {item('a')}
          <ListItem>
            <ListItemChild>
              <Text>
                <Cursor />
              </Text>
            </ListItemChild>
          </ListItem>
        </Unordered>,
      )
      const result = Editor(
        <Unordered>
          {item('a')}
          {item('x')}
          {item('')}
          {item('y')}
        </Unordered>,
      )

      editor.insertFragment(fragment())

      expect(editor.children).toEqual(result.children)
    })

    it('at the end of ListItem text THEN the first item merges and the rest join the list', () => {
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
          {item('ax')}
          {item('')}
          {item('y')}
        </Unordered>,
      )

      editor.insertFragment(fragment())

      expect(editor.children).toEqual(result.children)
    })

    it('in the middle of Paragraph text THEN the items stay in a list', () => {
      const editor = Editor(
        <Paragraph>
          <Text>
            a<Cursor />b
          </Text>
        </Paragraph>,
      )

      editor.insertFragment(fragment())

      expect(editor.children.every(node => !Slate.isListItem(node))).toBe(true)
    })
  })
})
