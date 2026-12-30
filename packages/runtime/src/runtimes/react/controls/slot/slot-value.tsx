'use client'

import {
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
  useEffect,
  useState,
  memo,
} from 'react'

import {
  SlotDefinition,
  SlotControl,
  join as joinResponsiveValues,
  type Breakpoints,
  type DataType,
  type ControlInstanceKey,
} from '@makeswift/controls'

import { type SlotConfig, type SlotPlaceholderConfig } from '../../../../controls/slot'

import { Element } from '../../components/Element'
import { getIndexes } from '../../../../components/utils/columns'
import { useResponsiveStyle } from '../../../../components/utils/responsive-style'

import { useBreakpoints } from '../../hooks/use-breakpoints'
import { useIsInBuilder } from '../../hooks/use-is-in-builder'
import { useControlInstance } from '../../hooks/use-control-instance'

import { pollBoxModel } from '../../poll-box-model'
import { useStyle } from '../../css-runtime/hooks/use-style'
import clsx from 'clsx'

import { NodeValue } from '../node-value'

export const SlotValue = memo(function SlotValue({
  instanceKey,
  ...props
}: {
  data: DataType<SlotDefinition<ReactNode>> | undefined
  instanceKey: ControlInstanceKey | undefined
  config: SlotConfig
}): ReactNode {
  return (
    <NodeValue instanceKey={instanceKey}>
      <SlotOrPlaceholder instanceKey={instanceKey} {...props} />
    </NodeValue>
  )
})

const SlotOrPlaceholder = ({
  data,
  instanceKey,
  config,
}: {
  data: DataType<SlotDefinition<ReactNode>> | undefined
  instanceKey: ControlInstanceKey | undefined
  config: SlotConfig
}): ReactNode => {
  const control = useControlInstance(instanceKey, SlotControl)
  const breakpoints = useBreakpoints()

  // TODO(miguel): While the UI shouldn't allow the state, we should probably check that at least
  // one element is visible.
  if (data == null || data.elements.length === 0) {
    return <Slot.Placeholder control={control} placeholder={config.unstable_placeholder} />
  }

  const { children, hasBlockElements } = getSlotChildren(control, breakpoints, data)

  return (
    <Slot control={control} layout={hasBlockElements ? 'block' : 'grid'}>
      {children}
    </Slot>
  )
}

// Block items sit directly in a block container, allowing for margin collapse. The grid items
// between them are grouped into runs that keep the flex grid.
function getSlotChildren(
  control: SlotControl | null,
  breakpoints: Breakpoints,
  data: SlotData,
): { children: ReactNode[]; hasBlockElements: boolean } {
  const children: ReactNode[] = []
  let run: ReactNode[] = []
  let runCount = 0

  const flushRun = () => {
    if (run.length === 0) return

    children.push(<Slot.Run key={`run:${runCount}`}>{run}</Slot.Run>)
    run = []
    runCount++
  }

  data.elements.forEach((element, i) => {
    const isBlock = isBlockItem(breakpoints, data, i)
    const item = (
      <Slot.Item
        key={element.key}
        control={control}
        grid={data.columns}
        index={i}
        layout={isBlock ? 'block' : 'grid'}
      >
        <Element element={element} />
      </Slot.Item>
    )

    if (isBlock) {
      flushRun()
      children.push(item)
    } else {
      run.push(item)
    }
  })

  // If no runs have been flushed, then there are no block elements
  if (children.length === 0) return { children: run, hasBlockElements: false }

  flushRun()

  return { children, hasBlockElements: true }
}

type SlotData = NonNullable<DataType<SlotDefinition<ReactNode>>>

// An element renders as a block when its layout is 'block' and it is alone on a full-width (or
// hidden) row at every breakpoint, using the same fallback between breakpoints as the items'
// responsive styles.
function isBlockItem(breakpoints: Breakpoints, data: SlotData, index: number): boolean {
  if (data.elements[index].layout !== 'block') return false

  return joinResponsiveValues(
    breakpoints,
    [data.columns],
    ([{ count = 12, spans = [[12]] } = {}]) => ({ count, spans }),
  ).every(({ value: { count, spans } }) => {
    const [rowIndex] = getIndexes(spans, index)
    const row = spans[rowIndex]

    return row.length === 1 && (row[0] === count || row[0] === 0)
  })
}

type SlotProps<T extends ElementType> = {
  as?: T
  control: SlotControl | null
  layout?: 'grid' | 'block'
  children?: ReactNode
  className?: string
}

export function Slot<T extends ElementType = 'div'>({
  as,
  control,
  layout = 'grid',
  children,
  className,
  ...restOfProps
}: SlotProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof SlotProps<T>>) {
  const As = as ?? 'div'
  const [element, setElement] = useState<Element | null>(null)
  const { className: baseClassName, styleElement: baseStyleElement } = useStyle(
    layout === 'block' ? BLOCK_CONTAINER_STYLE : GRID_CONTAINER_STYLE,
  )

  useEffect(() => {
    if (element == null || control == null) return

    return pollBoxModel({
      getElement: () => element,
      onBoxModelChange: boxModel => control.changeContainerBoxModel(boxModel),
    })
  }, [element, control])

  return (
    <>
      <As {...restOfProps} ref={setElement} className={clsx(baseClassName, className)}>
        {children}
      </As>
      {baseStyleElement}
    </>
  )
}

const GRID_CONTAINER_STYLE = { display: 'flex', flexWrap: 'wrap', width: '100%' } as const
const BLOCK_CONTAINER_STYLE = { display: 'block', width: '100%' } as const

Slot.Placeholder = SlotPlaceholder

Slot.Run = SlotRun

Slot.Item = SlotItem

// A run of grid items inside a block slot, laid out like the flat grid.
function SlotRun({ children }: { children?: ReactNode }): ReactNode {
  const { className, styleElement } = useStyle(GRID_CONTAINER_STYLE)

  return (
    <>
      <div className={className}>{children}</div>
      {styleElement}
    </>
  )
}

type SlotItemProps<T extends ElementType> = {
  as?: T
  control: SlotControl | null
  // @arvin: review for correctness
  grid: DataType<SlotDefinition<ReactNode>> extends undefined
    ? undefined
    : NonNullable<DataType<SlotDefinition<ReactNode>>>['columns']
  index: number
  layout?: 'grid' | 'block'
  children?: ReactNode
  className?: string
}

function SlotItem<T extends ElementType = 'div'>({
  as,
  control,
  grid,
  index,
  layout = 'grid',
  children,
  className,
  ...restOfProps
}: SlotItemProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof SlotItemProps<T>>): ReactNode {
  const As = as ?? 'div'
  const [element, setElement] = useState<Element | null>(null)
  const { className: baseClassName, styleElement: baseStyleElement } = useStyle({
    display: layout === 'block' ? 'block' : 'flex',
    ...useResponsiveStyle([grid], ([{ count = 12, spans = [[12]] } = {}]) => {
      const [rowIndex, columnIndex] = getIndexes(spans, index)
      const span = spans[rowIndex][columnIndex]

      if (span === 0) return { display: 'none' }

      // A block item fills its row on its own, so it needs no flex sizing.
      if (layout === 'block') return {}

      const flexBasis = `calc(100% * ${(span / count).toFixed(5)})`

      return { flexBasis, minWidth: flexBasis }
    }),
  })

  useEffect(() => {
    if (element == null || control == null) return

    return pollBoxModel({
      getElement: () => element,
      onBoxModelChange: boxModel => control.changeItemBoxModel(index, boxModel),
    })
  }, [element, control, index])

  return (
    <>
      <As {...restOfProps} ref={setElement} className={clsx(baseClassName, className)}>
        {children}
      </As>
      {baseStyleElement}
    </>
  )
}

type SlotPlaceholderProps = {
  control: SlotControl | null
  placeholder?: SlotPlaceholderConfig
}

const DEFAULT_SHOW_PLACEHOLDER_IN_BUILDER_ONLY = false
const DEFAULT_PLACEHOLDER_HEIGHT_PX = 80

function SlotPlaceholder({ control, placeholder }: SlotPlaceholderProps): ReactNode {
  const isInBuilder = useIsInBuilder()
  const [element, setElement] = useState<Element | null>(null)

  // TODO: When ready, we can default to only showing the slot placeholder in
  // the builder
  const showInBuilderOnly = placeholder?.builderOnly ?? DEFAULT_SHOW_PLACEHOLDER_IN_BUILDER_ONLY
  const placeholderHeight = placeholder?.height ?? DEFAULT_PLACEHOLDER_HEIGHT_PX
  const text = placeholder?.text

  const hidePlaceholder = showInBuilderOnly && !isInBuilder

  useEffect(() => {
    if (element == null || control == null) return

    return pollBoxModel({
      getElement: () => element,
      onBoxModelChange: boxModel => control.changeContainerBoxModel(boxModel),
    })
  }, [element, control])

  const { className: placeholderClassName, styleElement: placeholderStyleElement } = useStyle({
    width: '100%',
    background: 'rgba(161, 168, 194, 0.18)',
  })
  const { className: svgClassName, styleElement: svgStyleElement } = useStyle({
    overflow: 'visible',
    padding: 8,
  })

  return (
    <>
      <div
        ref={setElement}
        className={placeholderClassName}
        style={{
          height: hidePlaceholder ? 0 : placeholderHeight,
          visibility: hidePlaceholder ? 'hidden' : undefined,
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" className={svgClassName}>
          <rect
            x={0}
            y={0}
            width="100%"
            height="100%"
            strokeWidth={2}
            strokeDasharray="4 2"
            fill="none"
            stroke="rgba(161, 168, 194, 0.40)"
            rx="4"
            ry="4"
          />
          {text != null && (
            <text
              x="50%"
              y="50%"
              dominantBaseline="central"
              textAnchor="middle"
              fill="rgba(161, 168, 194, 0.80)"
              fontSize="14px"
              fontFamily="sans-serif"
              style={{ userSelect: 'none' }}
            >
              {text}
            </text>
          )}
        </svg>
        {svgStyleElement}
      </div>
      {placeholderStyleElement}
    </>
  )
}
