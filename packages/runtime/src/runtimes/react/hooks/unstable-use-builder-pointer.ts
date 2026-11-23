import { useCallback } from 'react'

import { type Point } from '../../../state/modules/read-write/pointer'
import { getPointer } from '../../../state/read-write-state'
import { isReadWriteState } from '../../../state/unified-state'

import { useStore } from './use-store'

/**
 * Returns a function that reads where the builder's pointer is over the page, in
 * client coordinates, or `null` when it is not over the page or there is no builder.
 *
 * It is a function and not a value because the pointer changes on every move, and a
 * caller usually needs it at one moment, such as when the builder's edit mode changes.
 */
export function unstable_useGetBuilderPointer(): () => Point | null {
  const store = useStore()

  return useCallback(() => {
    const state = store.getState()

    return isReadWriteState(state) ? getPointer(state) : null
  }, [store])
}
