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
import { partition } from '../../../../utils/partition'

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
 * prop resolution. Values sent from the host to the builder are handled by
 * the host code initiating the value change. The element is refreshed once
 * when content mode ends. All other prop changes trigger a server refresh.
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
  const refreshAfterContentModeRef = useRef(false)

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
      const {
        needsRefresh,
        leafProps,
        reactNodeInstances,
        updatedLeafInstances,
        nonReactInstancesUpdated,
      } = needsServerRefresh({
        resolvedProps,
        controlInstances,
        prevProps: prevPropsRef.current,
        prevLeafProps: prevLeafPropsRef.current,
      })

      updatedLeafInstances.forEach(instance =>
        instance.acknowledgePendingChange(getProp(resolvedProps, instance.propPath)),
      )

      if (needsRefresh) {
        applyServerRefresh(elementData, documentKey)
        refreshAfterContentModeRef.current = false
      } else {
        applyResolvedValueOverrides(reactNodeInstances, resolvedProps, documentKey)
        refreshAfterContentModeRef.current ||= nonReactInstancesUpdated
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
    applyServerRefresh,
    applyResolvedValueOverrides,
  ])

  // `applyServerRefresh` once the host is done editing in place, because inline editing
  // may only be an approximation of the component actually rendered with the prop value
  // TODO: ideally this would happen when the control edit is completed (such as removing
  // focus from the inline editor) instead of waiting until content mode is exited
  useEffect(() => {
    if (isContentMode || !refreshAfterContentModeRef.current || documentKey == null) return

    refreshAfterContentModeRef.current = false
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
}: {
  resolvedProps: Record<string, unknown>
  controlInstances: Record<string, ControlInstance> | null
  prevProps: Record<string, unknown>
  prevLeafProps: Set<string>
}): {
  needsRefresh: boolean
  leafProps: Set<string>
  reactNodeInstances: ControlInstance[]
  updatedLeafInstances: ControlInstance[]
  nonReactInstancesUpdated: boolean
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

  const [reactNodeInstances, nonReactNodeInstances] = partition(updatedLeafInstances, c =>
    c.resolvesToRenderableNode(),
  )

  const clientRenderedInstances = nonReactNodeInstances.filter(c =>
    c.isPendingChange(getProp(resolvedProps, c.propPath)),
  )

  const propKeysShownByClient = new Set(
    [...reactNodeInstances, ...clientRenderedInstances].map(c => c.propPath),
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
    updatedLeafInstances,
    nonReactInstancesUpdated: clientRenderedInstances.length > 0,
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
