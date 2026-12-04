import { useCallback } from 'react'

import { type Point } from '../../../state/modules/read-write/pointer'
import { getPointer } from '../../../state/read-write-state'
import { isReadWriteState } from '../../../state/unified-state'

import { useStore } from './use-store'

/**
 * Returns an accessor for the builder's pointer position over the page, in
 * client coordinates, or `null` when it is not over the page or there is no builder.
 */
export function useGetBuilderPointer(): () => Point | null {
  const store = useStore()

  return useCallback(() => {
    const state = store.getState()

    return isReadWriteState(state) ? getPointer(state) : null
  }, [store])
}
