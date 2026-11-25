'use client'

import { type PropsWithChildren, useEffect, useRef, startTransition, useCallback } from 'react'

import { ControlInstance } from '@makeswift/controls'

import { BuilderEditMode } from '../../../../state/modules/builder-edit-mode'
import { type ElementData } from '../../../../state/read-only-state'
import { getResolvedValueOverridesGeneration } from '../../../../state/read-write-state'
import { isReadWriteState } from '../../../../state/unified-state'
import {
  setResolvedValueOverride,
  clearStaleResolvedValueOverrides,
} from '../../../../state/actions/internal/read-write-actions'

import { useServerElementRefresh } from '../../hooks/use-server-element-refresh'
import { useBuilderEditMode } from '../../hooks/use-builder-edit-mode'
import { useElementData } from '../../hooks/use-element-data'
import { useControlDefs } from '../../hooks/use-control-defs'
import { useResolvedProps } from '../../hooks/use-resolved-props'
import { useControlInstances } from '../../components/control-instances-context'
import { useDispatch } from '../../hooks/use-dispatch'
import { useStore } from '../../hooks/use-store'
import { useDocumentKey } from '../../hooks/use-document-context'

import { getProp } from '../../../../utils/prop-by-path'
import { setUnion, setDifference } from '../../../../utils/set'
import { useControlledStyles } from '../../css-runtime/hooks/use-controlled-styles'

export const EditableServerElement = ({
  initialElementData,
  children,
}: PropsWithChildren<{ initialElementData: ElementData }>) => {
  const elementKey = initialElementData.key
  const elementData = useElementData({ elementKey })
  if (elementData == null) {
    // Element has been deleted
    return null
  }

  return (
    <EditableServerElementWrapper {...{ initialElementData, elementData }}>
      {children}
    </EditableServerElementWrapper>
  )
}

/**
 * Reflects edits to `elementData.props` in the server-rendered `children`.
 * Changes limited to existing `ReactNode` props are applied through client-side
 * overrides. Style prop changes are handled by the stylesheet engine during
 * prop resolution. All other prop changes trigger a server refresh.
 *
 * One exception, in content mode: a value that the host itself sent to the builder
 * through the prop's control. The host edits that prop in place and already shows
 * the value, and a refresh would replace what is being edited. The element is
 * refreshed once when content mode ends, so that what the server rendered does not
 * stay behind what the page shows.
 */
const EditableServerElementWrapper = ({
  initialElementData,
  elementData,
  children,
}: PropsWithChildren<{ initialElementData: ElementData; elementData: ElementData }>) => {
  const elementKey = initialElementData.key
  const store = useStore()
  const dispatch = useDispatch()
  const documentKey = useDocumentKey()

  const [_legacyDefs, definitions] = useControlDefs({ elementType: initialElementData.type })
  const { getStylesheet, styleElements } = useControlledStyles({ namespace: elementKey })

  const controlInstances = useControlInstances(elementKey)
  const resolvedProps = useResolvedProps({
    elementKey,
    propDefs: definitions,
    propData: elementData.props,
    controlInstances,
    getStylesheet,
  })

  const isContentMode = useBuilderEditMode() === BuilderEditMode.CONTENT
  const owesRefreshRef = useRef(false)

  const prevPropsRef = useRef(resolvedProps)
  const prevLeafPropsRef = useRef(
    getLeafPropsAndInstances(resolvedProps, controlInstances).leafProps,
  )

  const serverRefresh = useServerElementRefresh({ elementKey })
  const applyServerRefresh = useCallback(
    (elementData: ElementData, documentKey: string) =>
      startTransition(async () => {
        const state = store.getState()
        // Capture the overrides generation prior to initiating server refresh so that we
        // only clear the overrides that haven't been updated while the refresh is in flight
        const generation = isReadWriteState(state)
          ? getResolvedValueOverridesGeneration(state)
          : null

        await serverRefresh(elementData, () => {
          if (generation == null) return
          // need a nested `startTransition` here, see
          // https://react.dev/reference/react/useTransition#react-doesnt-treat-my-state-update-after-await-as-a-transition
          startTransition(() => {
            dispatch(clearStaleResolvedValueOverrides({ documentKey, elementKey, generation }))
          })
        })
      }),
    [serverRefresh, dispatch, store, elementKey],
  )

  const applyResolvedValueOverrides = useCallback(
    (instances: ControlInstance[], props: Record<string, unknown>, documentKey: string) =>
      instances.forEach(c =>
        dispatch(
          setResolvedValueOverride({
            documentKey,
            instanceKey: c.instanceKey,
            value: getProp(props, c.propPath),
          }),
        ),
      ),
    [dispatch],
  )

  useEffect(() => {
    if (documentKey == null) return

    if (children == null) {
      // If we don't have a server-rendered node (i.e. user just dropped the element to the page),
      // trigger a server re-render
      const { leafProps } = getLeafPropsAndInstances(resolvedProps, controlInstances)

      applyServerRefresh(elementData, documentKey)

      prevPropsRef.current = resolvedProps
      prevLeafPropsRef.current = leafProps
      return
    }

    if (resolvedProps !== prevPropsRef.current) {
      // If there was a change in resolved value, check if any of the changed props necessitate
      // a server refresh.
      //
      // Note that style props have stable class names and updating a style prop will not result
      // in a change to the resolved value, which is what we want. Dynamic style updates are handled
      // through a subscription mechanism that listens for changes to controlled style data in the
      // styles registry.
      const { needsRefresh, leafProps, reactNodeInstances, skippedHostValues } =
        needsServerRefresh({
          resolvedProps,
          controlInstances,
          prevProps: prevPropsRef.current,
          prevLeafProps: prevLeafPropsRef.current,
          isContentMode,
        })

      if (needsRefresh) {
        applyServerRefresh(elementData, documentKey)
        owesRefreshRef.current = false
      } else {
        applyResolvedValueOverrides(reactNodeInstances, resolvedProps, documentKey)
        owesRefreshRef.current ||= skippedHostValues
      }

      prevPropsRef.current = resolvedProps
      prevLeafPropsRef.current = leafProps
    }
  }, [
    children,
    resolvedProps,
    documentKey,
    elementData,
    controlInstances,
    isContentMode,
    applyServerRefresh,
    applyResolvedValueOverrides,
  ])

  // Catch up on the host's own values once the host is done editing in place.
  useEffect(() => {
    if (isContentMode || !owesRefreshRef.current || documentKey == null) return

    owesRefreshRef.current = false
    applyServerRefresh(elementData, documentKey)
  }, [isContentMode, documentKey, elementData, applyServerRefresh])

  return (
    <>
      {children}
      {styleElements}
    </>
  )
}

/**
 * Determines whether resolved prop changes require a server refresh and returns
 * the control-instance state needed to apply the update.
 */
const needsServerRefresh = ({
  resolvedProps,
  controlInstances,
  prevProps,
  prevLeafProps,
  isContentMode,
}: {
  resolvedProps: Record<string, unknown>
  controlInstances: Record<string, ControlInstance> | null
  prevProps: Record<string, unknown>
  prevLeafProps: Set<string>
  isContentMode: boolean
}): {
  needsRefresh: boolean
  leafProps: Set<string>
  reactNodeInstances: ControlInstance[]
  /** Whether a refresh was left out for a value that the host itself sent. */
  skippedHostValues: boolean
} => {
  const { leafInstances, leafProps } = getLeafPropsAndInstances(resolvedProps, controlInstances)

  const combinedLeafProps = setUnion(leafProps, prevLeafProps).values()
  const updatedLeafProps = new Set(
    [...combinedLeafProps].filter(
      propName => getProp(resolvedProps, propName) !== getProp(prevProps, propName),
    ),
  )

  const updatedLeafInstances = leafInstances.filter(instance =>
    updatedLeafProps.has(instance.propPath),
  )

  const reactNodeInstances = updatedLeafInstances.filter(c => c.resolvesToRenderableNode())

  // Each instance is asked once for each value its prop changes to; see `wasSentByHost`.
  const hostValueInstances = isContentMode
    ? updatedLeafInstances.filter(
        c => !c.resolvesToRenderableNode() && c.wasSentByHost(getProp(resolvedProps, c.propPath)),
      )
    : []

  const propKeysShownByClient = new Set(
    [...reactNodeInstances, ...hostValueInstances].map(c => c.propPath),
  )
  const newlyAddedLeafProps = setDifference(leafProps, prevLeafProps)

  // A server refresh is needed if some of the updated props are neither `ReactNode` props nor
  // values that the host itself sent, or we have newly observed props (typically `List` items).
  // Even when newly observed props are `ReactNode` props, we have to first render them on the
  // server to get them in the element tree before they can be updated client-side.
  const needsRefresh =
    setDifference(updatedLeafProps, propKeysShownByClient).size > 0 || newlyAddedLeafProps.size > 0

  return {
    needsRefresh,
    leafProps,
    reactNodeInstances,
    skippedHostValues: !needsRefresh && hostValueInstances.length > 0,
  }
}

/**
 *  Returns terminal prop paths with the corresponding control instances.
 */
const getLeafPropsAndInstances = (
  props: Record<string, unknown>,
  controlInstances: Record<string, ControlInstance> | null,
): {
  leafProps: Set<string>
  leafInstances: ControlInstance[]
} => {
  const topLevelInstances = Object.keys(props)
    .map(prop => controlInstances?.[prop])
    .filter(inst => inst != null)

  const leafInstances = getLeafInstances(topLevelInstances)
  const leafProps = new Set(leafInstances.map(c => c.propPath))
  return { leafProps, leafInstances }
}

/**
 * Flattens a control instance tree to its leaf (terminal) instances.
 */
const getLeafInstances = (instances: ControlInstance[]): ControlInstance[] =>
  instances.flatMap(instance =>
    instance.isCompositeProp() ? getLeafInstances(instance.children()) : [instance],
  )
