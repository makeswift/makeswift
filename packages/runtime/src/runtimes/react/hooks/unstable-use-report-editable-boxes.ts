import { useEffect } from 'react'

import { changeElementEditableBoxes } from '../../../state/builder-api/actions'
import { type BoxDisplayModel, getBox } from '../../../state/modules/read-write/box-models'
import deepEqual from '../../../utils/deepEqual'

import { useDispatch } from './use-dispatch'
import { useDocumentKey } from './use-document-context'
import { useIsInBuilder } from './use-is-in-builder'

/**
 * Tells the builder where the parts of an element are that the host edits in place
 * itself, so that the builder lets pointer events through to them in content mode.
 *
 * Call it from inside the element. `elements` must keep its identity while the
 * parts stay the same. The boxes are measured on every frame, like element box
 * models, and sent when they change.
 */
export function unstable_useReportEditableBoxes(
  elementKey: string,
  elements: readonly Element[],
): void {
  const dispatch = useDispatch()
  const documentKey = useDocumentKey()
  const isInBuilder = useIsInBuilder()

  useEffect(() => {
    if (!isInBuilder || documentKey == null || elements.length === 0) return

    let sentBoxModels: BoxDisplayModel[] = []

    const handleAnimationFrameRequest = () => {
      const boxModels = elements.filter(element => element.isConnected).map(getBox)

      if (!deepEqual(sentBoxModels, boxModels)) {
        sentBoxModels = boxModels
        dispatch(changeElementEditableBoxes(documentKey, elementKey, boxModels))
      }

      animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)
    }

    let animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)

    return () => {
      cancelAnimationFrame(animationFrameHandle)

      if (sentBoxModels.length > 0)
        dispatch(changeElementEditableBoxes(documentKey, elementKey, []))
    }
  }, [dispatch, documentKey, elementKey, elements, isInBuilder])
}
