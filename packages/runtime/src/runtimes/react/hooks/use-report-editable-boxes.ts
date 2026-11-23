import { useEffect } from 'react'

import { changeElementEditableBoxes } from '../../../state/builder-api/actions'
import { type BoxDisplayModel, getBox } from '../../../state/modules/read-write/box-models'
import deepEqual from '../../../utils/deepEqual'

import { useDispatch } from './use-dispatch'
import { useDocumentKey } from './use-document-context'
import { useIsInBuilder } from './use-is-in-builder'

/**
 * Reports boxes of content that can be edited inline as implemented by the host.
 *
 * This hook should only be used inside the element's component.
 */
export function useReportEditableBoxes(elementKey: string, htmlElements: readonly Element[]): void {
  const dispatch = useDispatch()
  const documentKey = useDocumentKey()
  const isInBuilder = useIsInBuilder()

  useEffect(() => {
    if (!isInBuilder || documentKey == null || htmlElements.length === 0) return

    let previousBoxModels: BoxDisplayModel[] = []

    const handleAnimationFrameRequest = () => {
      const boxModels = htmlElements.filter(element => element.isConnected).map(getBox)

      if (!deepEqual(previousBoxModels, boxModels)) {
        previousBoxModels = boxModels
        dispatch(changeElementEditableBoxes(documentKey, elementKey, boxModels))
      }

      animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)
    }

    let animationFrameHandle = requestAnimationFrame(handleAnimationFrameRequest)

    return () => {
      cancelAnimationFrame(animationFrameHandle)

      if (previousBoxModels.length > 0)
        dispatch(changeElementEditableBoxes(documentKey, elementKey, []))
    }
  }, [dispatch, documentKey, elementKey, htmlElements, isInBuilder])
}
