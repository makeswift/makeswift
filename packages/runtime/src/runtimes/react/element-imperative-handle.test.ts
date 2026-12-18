/** @jest-environment jsdom */

import { StyleControl } from '@makeswift/controls'

import { ElementImperativeHandle } from './element-imperative-handle'

test('tracks changes to the component root without writing control data', () => {
  const element = document.createElement('button')
  element.style.cssText =
    'padding: 12px 20px; border-bottom: 2px dashed red; border-top-left-radius: 12px'
  document.body.append(element)
  const handle = new ElementImperativeHandle()
  handle.callback(() => element)
  const sendMessage = jest.fn()
  const className = new StyleControl({
    instanceKey: { elementKey: 'button', propPath: 'className' },
    sendMessage,
  })

  try {
    expect(handle.getBoxModel()?.computedStyle).toBeUndefined()
    handle.setPropControllers({ className })
    const before = handle.getBoxModel()
    element.style.paddingLeft = '8.5px'
    element.style.borderTopLeftRadius = '16px'
    const after = handle.getBoxModel()

    expect(before?.padding).toEqual({ top: 12, bottom: 12, left: 20, right: 20 })
    expect(before?.computedStyle).toMatchObject({
      borderTopLeftRadius: '12px',
      borderBottomStyle: 'dashed',
      borderBottomColor: getComputedStyle(element).borderBottomColor,
    })
    expect(after?.padding.left).toBe(8.5)
    expect(after?.computedStyle?.borderTopLeftRadius).toBe('16px')
    expect(sendMessage).not.toHaveBeenCalled()
  } finally {
    element.remove()
  }
})
