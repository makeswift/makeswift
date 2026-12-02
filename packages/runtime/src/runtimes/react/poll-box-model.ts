import { type Data } from '@makeswift/controls'

import { BoxDisplayModel, getBox } from '../../state/modules/read-write/box-models'
import deepEqual from '../../utils/deepEqual'

/** Measures on every animation frame and calls `onChange` when the value changes. */
function poll<T extends Data>(
  measure: () => T,
  initial: T,
  onChange: (value: T) => void,
): () => void {
  let current = initial

  const handleAnimationFrameRequest = () => {
    const measured = measure()

    if (!deepEqual(current, measured)) {
      current = measured

      onChange(current)
    }

    animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)
  }

  let animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)

  return () => {
    cancelAnimationFrame(animationFrameHandle)

    onChange(initial)
  }
}

export function pollBoxModel({
  getElement,
  onBoxModelChange,
}: {
  getElement: () => Element | null
  onBoxModelChange(boxModel: BoxDisplayModel | null): void
}): () => void {
  return poll(
    () => {
      const element = getElement()

      return element == null ? null : getBox(element)
    },
    null,
    onBoxModelChange,
  )
}

export function pollBoxModels({
  elements,
  onBoxModelsChange,
}: {
  elements: readonly Element[]
  onBoxModelsChange(boxModels: BoxDisplayModel[]): void
}): () => void {
  return poll(
    () => elements.filter(element => element.isConnected).map(getBox),
    [],
    onBoxModelsChange,
  )
}
