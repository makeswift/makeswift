import { ControlDataTypeKey } from '../../common'
import { type DeserializedRecord } from '../../serialization'

import { TextArea } from '../text-area'

import {
  unstable_HtmlText,
  unstable_HtmlTextControl,
  unstable_HtmlTextDefinition,
} from './html-text'

describe('unstable_HtmlText', () => {
  test('resolves to the saved HTML', () => {
    const def = unstable_HtmlText({ defaultValue: 'Default' })

    expect(def.resolveValueFromData('<b>Hi</b>')).toBe('<b>Hi</b>')
  })

  test('resolves to the default when nothing is saved', () => {
    expect(
      unstable_HtmlText({ defaultValue: 'Default' }).resolveValueFromData(
        undefined,
      ),
    ).toBe('Default')
    expect(unstable_HtmlText().resolveValueFromData(undefined)).toBeUndefined()
  })

  test('reads what a text control saved for the same prop', () => {
    const saved = TextArea().toData('<b>Hi</b>')

    expect(saved).toMatchObject({ [ControlDataTypeKey]: expect.any(String) })
    expect(unstable_HtmlText().safeParse(saved)).toEqual({
      success: true,
      data: saved,
    })
    expect(unstable_HtmlText().resolveValueFromData(saved)).toBe('<b>Hi</b>')
  })

  test('saves the HTML as a plain string', () => {
    expect(unstable_HtmlText().toData('<b>Hi</b>')).toBe('<b>Hi</b>')
  })

  test('survives serialization', () => {
    const def = unstable_HtmlText({ label: 'Title', defaultValue: 'Default' })
    const serialized = {
      type: unstable_HtmlTextDefinition.type,
      config: def.config,
    } as unknown as DeserializedRecord

    expect(unstable_HtmlTextDefinition.deserialize(serialized)).toEqual(def)
  })

  test('rejects a serialized control of another type', () => {
    expect(() =>
      unstable_HtmlTextDefinition.deserialize({
        type: 'other',
        config: {},
      } as unknown as DeserializedRecord),
    ).toThrow()
  })

  test('its instance sends edited HTML to the builder', () => {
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
    expect(control.resolvesToRenderableNode()).toBe(false)
  })

  test('its instance asks the builder for what an editor with focus needs', () => {
    const sendMessage = jest.fn()
    const control = unstable_HtmlText().createInstance({
      instanceKey: { elementKey: 'element', propPath: 'title' },
      sendMessage,
    })

    control.select()
    control.switchToBuildMode()

    expect(sendMessage.mock.calls).toEqual([
      [{ type: unstable_HtmlTextControl.SELECT }],
      [{ type: unstable_HtmlTextControl.SWITCH_TO_BUILD_MODE }],
    ])
  })

  describe('wasSentByHost', () => {
    const instance = () =>
      unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage: jest.fn(),
      })

    test('knows a value that the host sent, once', () => {
      const control = instance()

      control.onChange('Hello')

      expect(control.wasSentByHost('Hello')).toBe(true)
      expect(control.wasSentByHost('Hello')).toBe(false)
    })

    test('knows each of several values still on their way back', () => {
      const control = instance()

      control.onChange('H')
      control.onChange('He')
      control.onChange('H')

      expect(control.wasSentByHost('H')).toBe(true)
      expect(control.wasSentByHost('He')).toBe(true)
      expect(control.wasSentByHost('H')).toBe(true)
    })

    test('does not know a value that the host did not send', () => {
      const control = instance()

      control.onChange('Hello')

      expect(control.wasSentByHost('Howdy')).toBe(false)
      expect(control.wasSentByHost(undefined)).toBe(false)
    })

    test('gives up on what was sent before a value that came back', () => {
      const control = instance()

      control.onChange('H')
      control.onChange('He')

      expect(control.wasSentByHost('He')).toBe(true)
      expect(control.wasSentByHost('H')).toBe(false)
    })

    test('gives up on what it sent when the builder has a value of its own', () => {
      const control = instance()

      control.onChange('Hello')

      expect(control.wasSentByHost('From the panel')).toBe(false)
      expect(control.wasSentByHost('Hello')).toBe(false)
    })
  })
})
