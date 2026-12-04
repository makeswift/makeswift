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
  })

  describe('pending changes', () => {
    const instance = () =>
      unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage: jest.fn(),
      })

    describe('isPendingChange', () => {
      test('is true for a value sent by `onChange`', () => {
        const control = instance()

        control.onChange('Hello')

        expect(control.isPendingChange('Hello')).toBe(true)
      })

      test('is false for a value that was not sent', () => {
        const control = instance()

        control.onChange('Hello')

        expect(control.isPendingChange('Howdy')).toBe(false)
        expect(control.isPendingChange(undefined)).toBe(false)
      })

      test('leaves the value pending', () => {
        const control = instance()

        control.onChange('Hello')
        control.isPendingChange('Hello')

        expect(control.isPendingChange('Hello')).toBe(true)
      })
    })

    describe('acknowledgePendingChange', () => {
      test('a sent value is no longer pending once acknowledged', () => {
        const control = instance()

        control.onChange('Hello')
        control.acknowledgePendingChange('Hello')

        expect(control.isPendingChange('Hello')).toBe(false)
      })

      test('keeps the values sent after the acknowledged one', () => {
        const control = instance()

        control.onChange('H')
        control.onChange('He')
        control.onChange('H')

        control.acknowledgePendingChange('H')

        expect(control.isPendingChange('He')).toBe(true)
        expect(control.isPendingChange('H')).toBe(true)

        control.acknowledgePendingChange('He')

        expect(control.isPendingChange('H')).toBe(true)

        control.acknowledgePendingChange('H')

        expect(control.isPendingChange('H')).toBe(false)
      })

      test('discards the values sent before the acknowledged one', () => {
        const control = instance()

        control.onChange('H')
        control.onChange('He')

        control.acknowledgePendingChange('He')

        expect(control.isPendingChange('H')).toBe(false)
      })

      test('discards every value when the acknowledged one was not sent', () => {
        const control = instance()

        control.onChange('Hello')

        control.acknowledgePendingChange('From the panel')

        expect(control.isPendingChange('Hello')).toBe(false)
      })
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
