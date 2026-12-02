import { createBox } from 'css-box-model'

import { testDefinition, testResolveValue } from '../../testing/test-definition'

import {
  unstable_HtmlText,
  unstable_HtmlTextControl,
  unstable_HtmlTextDefinition,
} from './html-text'

describe('unstable_HtmlText', () => {
  describe('constructor', () => {
    test.each(['<b>Toy Story</b>', 'Cars', undefined])(
      'call with default value `%s` returns definition',
      (value) => {
        expect(
          unstable_HtmlText({
            label: 'HtmlText',
            defaultValue: value,
          }),
        ).toMatchSnapshot()
      },
    )

    test('disallows extraneous properties', () => {
      unstable_HtmlText({
        label: undefined,
        defaultValue: undefined,
        // @ts-expect-error
        extra: 'extra',
      })
    })
  })

  describe('assignability', () => {
    function assignTest(_def: unstable_HtmlTextDefinition) {}
    assignTest(unstable_HtmlText())
    assignTest(unstable_HtmlText({ label: 'HtmlText' }))
    assignTest(unstable_HtmlText({ defaultValue: '<b>text</b>' }))
    assignTest(unstable_HtmlText({ defaultValue: 'text' as string }))
    assignTest(unstable_HtmlText({ label: undefined, defaultValue: undefined }))
  })

  describe('createInstance', () => {
    test('onChange sends the edited HTML', () => {
      const sendMessage = jest.fn()
      const control = unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage,
      })

      control.onChange('<b>Hi</b>')

      expect(sendMessage).toHaveBeenCalledWith({
        type: unstable_HtmlTextControl.ON_CHANGE,
        value: '<b>Hi</b>',
      })
    })

    test('select sends its message', () => {
      const sendMessage = jest.fn()
      const control = unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage,
      })

      control.select()

      expect(sendMessage.mock.calls).toEqual([
        [{ type: unstable_HtmlTextControl.SELECT }],
      ])
    })

    test('switchToBuildMode sends its message', () => {
      const sendMessage = jest.fn()
      const control = unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage,
      })

      control.switchToBuildMode()

      expect(sendMessage.mock.calls).toEqual([
        [{ type: unstable_HtmlTextControl.SWITCH_TO_BUILD_MODE }],
      ])
    })

    test('changeBoxModels sends the boxes of its texts', () => {
      const sendMessage = jest.fn()
      const control = unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage,
      })
      const boxModel = createBox({
        borderBox: { top: 0, right: 10, bottom: 10, left: 0 },
      })

      control.changeBoxModels([boxModel])

      expect(sendMessage.mock.calls).toEqual([
        [
          {
            type: unstable_HtmlTextControl.CHANGE_BOX_MODELS,
            payload: { boxModels: [boxModel] },
          },
        ],
      ])
    })
  })
})

describe.each([
  [
    unstable_HtmlText({ defaultValue: '<b>Up</b>', label: 'visible' }),
    ['<i>Toy Story 3</i>', "Monster's Inc."],
  ],
  [unstable_HtmlText({ label: 'HtmlText' }), ['<p>WALL-E</p>', 'Ratatouille']],
])('unstable_HtmlText', (def, values) => {
  const invalidValues = [null, false, 5, []]
  testDefinition(def, values, invalidValues)
  testResolveValue(def, values)
})
