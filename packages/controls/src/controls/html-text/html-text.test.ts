import { ControlDataTypeKey } from '../../common'
import { type DeserializedRecord } from '../../serialization'

import { Code } from '../code'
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

  test('saves what a text area saves, by default and for each fallback but code', () => {
    const textArea = TextArea().toData('<b>Hi</b>')

    expect(unstable_HtmlText().toData('<b>Hi</b>')).toEqual(textArea)
    expect(
      unstable_HtmlText({ fallback: 'text-area' }).toData('<b>Hi</b>'),
    ).toEqual(textArea)
    expect(
      unstable_HtmlText({ fallback: 'hidden' }).toData('<b>Hi</b>'),
    ).toEqual(textArea)
  })

  test('saves what a code control saves when its fallback is code', () => {
    const def = unstable_HtmlText({ fallback: 'code' })
    const saved = def.toData('<b>Hi</b>')

    expect(saved).toEqual(Code().toData('<b>Hi</b>'))
    expect(def.resolveValueFromData(saved)).toBe('<b>Hi</b>')
  })

  test('is translated as a text area is, but not as code', () => {
    const saved = unstable_HtmlText().toData('<b>Hi</b>')

    expect(unstable_HtmlText().getTranslatableData(saved)).toEqual(saved)
    expect(
      unstable_HtmlText({ fallback: 'code' }).getTranslatableData(saved),
    ).toBeNull()
  })

  test('survives serialization', () => {
    const def = unstable_HtmlText({
      label: 'Title',
      defaultValue: 'Default',
      fallback: 'code',
    })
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

  describe('formats', () => {
    const instance = () => {
      const sendMessage = jest.fn()
      const control = unstable_HtmlText().createInstance({
        instanceKey: { elementKey: 'element', propPath: 'title' },
        sendMessage,
      })

      return { control, sendMessage }
    }

    test('tells the builder the formats at the selection, or that no text is open', () => {
      const { control, sendMessage } = instance()

      control.changeFormats({ bold: true, italic: false, link: null })
      control.changeFormats(null)

      expect(sendMessage.mock.calls).toEqual([
        [
          {
            type: unstable_HtmlTextControl.CHANGE_FORMATS,
            formats: { bold: true, italic: false, link: null },
          },
        ],
        [{ type: unstable_HtmlTextControl.CHANGE_FORMATS, formats: null }],
      ])
    })

    test('tells the builder where the selection is, or that no text is open', () => {
      const { control, sendMessage } = instance()
      const selection = {
        selectionInProgress: false,
        selectionRects: [{ x: 10, y: 20, width: 30, height: 16 }],
        textRect: { x: 0, y: 16, width: 200, height: 48 },
      }

      control.changeSelection(selection)
      control.changeSelection(null)

      expect(sendMessage.mock.calls).toEqual([
        [{ type: unstable_HtmlTextControl.CHANGE_SELECTION, selection }],
        [{ type: unstable_HtmlTextControl.CHANGE_SELECTION, selection: null }],
      ])
    })

    test('hands what the toolbar sets to the editor the host gave it', () => {
      const { control } = instance()
      const applyFormats = jest.fn()

      control.setEditor(applyFormats)
      control.recv({
        type: unstable_HtmlTextControl.APPLY_FORMATS,
        formats: { bold: true },
      })

      expect(applyFormats).toHaveBeenCalledWith({ bold: true })
    })

    test('drops what the panel sets when the host has no text open', () => {
      const { control } = instance()
      const applyFormats = jest.fn()

      control.setEditor(applyFormats)
      control.setEditor(null)

      expect(() =>
        control.recv({
          type: unstable_HtmlTextControl.APPLY_FORMATS,
          formats: { bold: true },
        }),
      ).not.toThrow()
      expect(applyFormats).not.toHaveBeenCalled()
    })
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
