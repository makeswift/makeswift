import { type CSSObject } from '@emotion/serialize'
import {
  BorderBottomProperty,
  BorderLeftProperty,
  BorderProperty,
  BorderRightProperty,
  BorderStyleProperty,
  BorderTopProperty,
} from 'csstype'
import { colorToString } from '../components/utils/colorToString'
import { ColorValue } from '../components/utils/types'

/**
 * @see https://developer.mozilla.org/en-US/docs/Web/CSS/border-top#constituent_properties
 *
 * @todos
 * - Change `width` to be a `Length`
 * - Remove `null` from possible values
 * - Remove `undefined` from possible values and make fields optional
 */
export type BorderSideShorthandPropertyData = {
  width?: number | null | undefined
  style: BorderStyleProperty
  color?: ColorValue | null
}

/**
 * @see https://developer.mozilla.org/en-US/docs/Web/CSS/border
 *
 * @todos
 * - Remove `null` from possible values
 * - Remove `undefined` from possible values and make fields optional
 */
export type BorderPropertyData = {
  borderTop?:
    | BorderSideShorthandPropertyData
    | BorderTopProperty<string | number>
    | null
    | undefined
  borderRight?:
    | BorderSideShorthandPropertyData
    | BorderRightProperty<string | number>
    | null
    | undefined
  borderBottom?:
    | BorderSideShorthandPropertyData
    | BorderBottomProperty<string | number>
    | null
    | undefined
  borderLeft?:
    | BorderSideShorthandPropertyData
    | BorderLeftProperty<string | number>
    | null
    | undefined
}

export function borderPropertyDataToStyle(
  data: BorderPropertyData,
  defaultValue: BorderPropertyData = {},
  { preserveColor = false } = {},
): CSSObject {
  const style: Record<string, string> = {}
  for (const key of ['borderTop', 'borderRight', 'borderBottom', 'borderLeft'] as const) {
    const side = data[key] ?? defaultValue[key]
    if (side == null) continue

    if (preserveColor && typeof side === 'object' && side.color == null) {
      style[`${key}Width`] = `${side.width ?? 0}px`
      style[`${key}Style`] = side.style
    } else {
      style[key] = borderSideToString(side)
    }
  }

  return style
}

function borderSideToString(
  borderSide: BorderSideShorthandPropertyData | BorderProperty<string | number>,
): string {
  if (typeof borderSide === 'string') return borderSide

  if (typeof borderSide === 'number') return `${borderSide}px`

  const { width, color, style } = borderSide

  return `${width != null ? width : 0}px ${style} ${color != null ? colorToString(color) : 'black'}`
}
