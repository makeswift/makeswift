/** @jsxRuntime classic */
/** @jsx jsx */

import {
  jsx,
  Editor,
  ListItem,
  ListItemChild,
  Paragraph,
  Unordered,
  Ordered,
  Link,
  Text,
  Fragment,
} from '../../test-helpers'
import { Editor as SlateEditor } from 'slate'

const itemChild = (text: string) => (
  <ListItemChild>
    <Text>{text}</Text>
  </ListItemChild>
)

const item = (text: string) => <ListItem>{itemChild(text)}</ListItem>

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
        {itemChild('b')}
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
        {item('a')}
        {itemChild('b')}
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

  it('WHEN ListItem is not inside a list THEN normalization wraps it in an unordered list', () => {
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
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has extra ListItemChild THEN each one moves into its own ListItem', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('a')}
          {itemChild('')}
          {itemChild('b')}
          {itemChild('c')}
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        {item('a')}
        {item('')}
        {item('b')}
        {item('c')}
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
          {itemChild('parent')}
          <Unordered>
            {item('a')}
            {item('')}
            {item('b')}
            {item('c')}
          </Unordered>
        </ListItem>
      </Unordered>,
    )

    const childrenBefore = editor.children
    const selectionBefore = editor.selection

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(childrenBefore)
    expect(editor.selection).toEqual(selectionBefore)
  })

  it('WHEN nested listitem has extra ListItemChild THEN each one moves into its own ListItem', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('parent')}
          <Unordered>
            <ListItem>
              {itemChild('a')}
              {itemChild('')}
              {itemChild('b')}
              {itemChild('c')}
            </ListItem>
          </Unordered>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          {itemChild('parent')}
          <Unordered>
            {item('a')}
            {item('')}
            {item('b')}
            {item('c')}
          </Unordered>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has a second nested list THEN it merges into the first and takes its type', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('parent')}
          <Unordered>{item('a')}</Unordered>
          <Ordered>
            {item('b')}
            {item('c')}
          </Ordered>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          {itemChild('parent')}
          <Unordered>
            {item('a')}
            {item('b')}
            {item('c')}
          </Unordered>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has many nested lists THEN they all merge into the first', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('parent')}
          <Unordered>
            {item('a')} {item('b')} {item('c')}
          </Unordered>
          <Ordered>
            {item('d')} {item('e')}{' '}
          </Ordered>
          <Unordered>
            {item('f')} {item('g')} {item('h')}
          </Unordered>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          {itemChild('parent')}
          <Unordered>
            {item('a')}
            {item('b')}
            {item('c')}
            {item('d')}
            {item('e')}
            {item('f')}
            {item('g')}
            {item('h')}
          </Unordered>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has an extra ListItemChild between two lists THEN each list stays with the ListItemChild before it', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('first')}
          <Unordered>{item('a')}</Unordered>
          {itemChild('second')}
          <Ordered>{item('b')}</Ordered>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        <ListItem>
          {itemChild('first')}
          <Unordered>{item('a')}</Unordered>
        </ListItem>
        <ListItem>
          {itemChild('second')}
          <Ordered>{item('b')}</Ordered>
        </ListItem>
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN listitem has an inline element after its ListItemChild THEN normalization removes it and ends', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('a')}
          <Link>
            <Text>b</Text>
          </Link>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(<Unordered>{item('a')}</Unordered>)

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
  })

  it('WHEN ListItemChild holds ListItems THEN they move into the parent list', () => {
    const editor = Editor(
      <Unordered>
        {item('Fruit')}
        <ListItem>
          <ListItemChild>
            {item('Apple')}
            {item('Banana')}
          </ListItemChild>
        </ListItem>
      </Unordered>,
    )
    const result = Editor(
      <Unordered>
        {item('Fruit')}
        {item('Apple')}
        {item('Banana')}
      </Unordered>,
    )

    SlateEditor.normalize(editor, { force: true })

    expect(editor.children).toEqual(result.children)
    expect(editor.selection).toEqual(result.selection)
  })

  it('WHEN ListItem is inside another ListItem THEN it is lifted into the parent list', () => {
    const editor = Editor(
      <Unordered>
        <ListItem>
          {itemChild('a')}
          {item('b')}
        </ListItem>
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
    expect(editor.selection).toEqual(result.selection)
  })
})
