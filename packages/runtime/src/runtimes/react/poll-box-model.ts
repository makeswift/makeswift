import { BoxDisplayModel, getBox } from '../../state/modules/read-write/box-models'
import deepEqual from '../../utils/deepEqual'

export function pollBoxModels({
  getElements,
  measure = getBox,
  onBoxModelsChange,
}: {
  getElements: () => readonly Element[]
  measure?: typeof getBox
  onBoxModelsChange(boxModels: BoxDisplayModel[]): void
}): () => void {
  let previousBoxModels: BoxDisplayModel[] = []

  const handleAnimationFrameRequest = () => {
    const htmlElements = getElements()
    const boxModels = htmlElements.filter(element => element.isConnected).map(measure)

    if (!deepEqual(previousBoxModels, boxModels)) {
      previousBoxModels = boxModels

      onBoxModelsChange(boxModels)
    }

    animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)
  }

  let animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)

  return () => {
    cancelAnimationFrame(animationFrameHandle)

    onBoxModelsChange([])
  }
}

export function pollBoxModel({
  getElement,
  measure,
  onBoxModelChange,
}: {
  getElement: () => Element | null
  measure?: typeof getBox
  onBoxModelChange(boxModel: BoxDisplayModel | null): void
}): () => void {
  return pollBoxModels({
    measure,
    getElements: () => {
      const element = getElement()
      return element != null ? [element] : []
    },

    onBoxModelsChange: (boxModels: BoxDisplayModel[]) => {
      onBoxModelChange(boxModels.length < 1 ? null : boxModels[0])
    },
  })
}
