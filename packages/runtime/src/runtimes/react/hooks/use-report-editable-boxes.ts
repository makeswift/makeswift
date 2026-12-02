import { useEffect } from 'react'

import { type unstable_HtmlTextControl as HtmlTextControl } from '@makeswift/controls'

import { pollBoxModels } from '../poll-box-model'

import { useIsInBuilder } from './use-is-in-builder'

/**
 * Reports to the builder, through `control`, the boxes of the elements that the
 * host edits in place. The builder lets clicks through to them in content mode.
 *
 * `htmlElements` should keep its identity while the elements do not change.
 */
export function useReportEditableBoxes(
  control: HtmlTextControl | null,
  htmlElements: readonly Element[],
): void {
  const isInBuilder = useIsInBuilder()

  useEffect(() => {
    if (!isInBuilder || control == null || htmlElements.length === 0) return

    return pollBoxModels({
      elements: htmlElements,
      onBoxModelsChange: boxModels => control.changeBoxModels(boxModels),
    })
  }, [control, htmlElements, isInBuilder])
}
