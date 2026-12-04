import { useEffect } from 'react'

import { changeElementEditableBoxes } from '../../../state/builder-api/actions'

import { pollBoxModels } from '../poll-box-model'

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

    return pollBoxModels({
      getElements: () => htmlElements,
      onBoxModelsChange: boxModels =>
        dispatch(changeElementEditableBoxes(documentKey, elementKey, boxModels)),
    })
  }, [dispatch, documentKey, elementKey, htmlElements, isInBuilder])
}
