/** @jsxRuntime classic */
/** @jsx jsx */

import { type JSX } from 'react'

import {
  jsx,
  Editor,
  Fragment,
  ListItem,
  ListItemChild,
  Paragraph,
  Unordered,
  Text,
} from '../../../test-helpers'
import { sanitizeFragment } from '../../utils/sanitizeFragment'

const nodes = (input: JSX.Element) => Editor(input).children

const item = (text: string) => (
  <ListItem>
    <ListItemChild>
      <Text>{text}</Text>
    </ListItemChild>
  </ListItem>
)

describe('sanitizeFragment', () => {
  it('WHEN a list-item-child has no list-item parent THEN it becomes a paragraph', () => {
    const fragment = nodes(
      <Fragment>
        <ListItemChild>
          <Text>one</Text>
        </ListItemChild>
        <ListItemChild>
          <Text />
        </ListItemChild>
      </Fragment>,
    )

    const result = nodes(
      <Fragment>
        <Paragraph>
          <Text>one</Text>
        </Paragraph>
        <Paragraph>
          <Text />
        </Paragraph>
      </Fragment>,
    )

    expect(sanitizeFragment(fragment)).toEqual(result)
  })

  it('WHEN a list has no block children THEN it becomes a paragraph', () => {
    const fragment = nodes(
      <Unordered>
        <Text>one</Text>
      </Unordered>,
    )

    const result = nodes(
      <Paragraph>
        <Text>one</Text>
      </Paragraph>,
    )

    expect(sanitizeFragment(fragment)).toEqual(result)
  })

  it('WHEN list-items have no list THEN each run goes into one bullet list', () => {
    const fragment = nodes(
      <Fragment>
        {item('one')}
        {item('two')}
        <Paragraph>
          <Text>three</Text>
        </Paragraph>
      </Fragment>,
    )

    const result = nodes(
      <Fragment>
        <Unordered>
          {item('one')}
          {item('two')}
        </Unordered>
        <Paragraph>
          <Text>three</Text>
        </Paragraph>
      </Fragment>,
    )

    expect(sanitizeFragment(fragment)).toEqual(result)
  })

  it('WHEN a list-item has several list-item-child nodes THEN each one gets its own list-item', () => {
    const fragment = nodes(
      <Unordered>
        <ListItem>
          <ListItemChild>
            <Text>one</Text>
          </ListItemChild>
          <ListItemChild>
            <Text>two</Text>
          </ListItemChild>
          <Unordered>{item('nested')}</Unordered>
        </ListItem>
      </Unordered>,
    )

    const result = nodes(
      <Unordered>
        {item('one')}
        <ListItem>
          <ListItemChild>
            <Text>two</Text>
          </ListItemChild>
          <Unordered>{item('nested')}</Unordered>
        </ListItem>
      </Unordered>,
    )

    expect(sanitizeFragment(fragment)).toEqual(result)
  })

  it('WHEN the fragment is valid THEN it is unchanged', () => {
    const fragment = nodes(
      <Fragment>
        <Paragraph>
          <Text>a</Text>
        </Paragraph>
        <Unordered>
          <ListItem>
            <ListItemChild>
              <Text>b</Text>
            </ListItemChild>
            <Unordered>{item('c')}</Unordered>
          </ListItem>
        </Unordered>
      </Fragment>,
    )

    expect(sanitizeFragment(fragment)).toEqual(fragment)
  })
})
