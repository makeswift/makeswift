import { StyleControl, type AnyControlInstance } from '@makeswift/controls'
import { Descriptor } from '../../prop-controllers/descriptors'
import { DescriptorsPropControllers } from '../../prop-controllers/instances'
import {
  type BoxModelHandle,
  type BoxDisplayModel,
  getBox,
  getStyleBox,
  isMeasurable,
} from '../../state/modules/read-write/box-models'
import {
  isPropControllersHandle,
  PropControllersHandle,
} from '../../state/modules/read-write/prop-controllers'

function hasStyleControl(control: AnyControlInstance): boolean {
  return (
    control instanceof StyleControl ||
    (control.isCompositeProp() && control.children().some(hasStyleControl))
  )
}

export class ElementImperativeHandle<
    T extends Record<string, Descriptor> = Record<string, Descriptor>,
  >
  implements BoxModelHandle, PropControllersHandle<T>
{
  private getCurrent: () => unknown = () => null
  private measureElement = getBox
  private lastPropControllers: DescriptorsPropControllers<T> | null = null

  callback(getCurrent: () => unknown) {
    const current = this.getCurrent()

    if (current === null) this.setPropControllers(null)

    this.getCurrent = getCurrent

    if (this.lastPropControllers !== null) this.setPropControllers(this.lastPropControllers)
  }

  getBoxModel(): BoxDisplayModel | null {
    const current = this.getCurrent()

    if (!isMeasurable(current)) return null
    return current instanceof Element ? this.measureElement(current) : current.getBoxModel()
  }

  setPropControllers(propControllers: DescriptorsPropControllers<T> | null): void {
    const current = this.getCurrent()

    if (isPropControllersHandle(current)) current.setPropControllers(propControllers)

    this.measureElement =
      propControllers != null && Object.values(propControllers).some(hasStyleControl)
        ? getStyleBox
        : getBox
    this.lastPropControllers = propControllers
  }

  getDomNode(): Element | null {
    const current = this.getCurrent()

    if (isDomNodeHandle(current)) return current.getDomNode()

    return current instanceof Element ? current : null
  }
}

type DomNodeHandle = {
  getDomNode(): Element | null
}

export function isDomNodeHandle(value: unknown): value is DomNodeHandle {
  if (
    typeof value === 'object' &&
    value !== null &&
    'getDomNode' in value &&
    typeof (value as { getDomNode: unknown }).getDomNode === 'function'
  ) {
    return true
  }

  return false
}
