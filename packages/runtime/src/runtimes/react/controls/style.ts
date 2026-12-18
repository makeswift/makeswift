import { type CSSObject } from '@emotion/serialize'
import {
  Style,
  findBreakpointOverride,
  shallowMergeFallbacks,
  type ResponsiveValue,
  type StyleProperty,
  type ResolvedStyleDefaults,
  type FontSizePropertyData,
  type WidthPropertyData,
  type ResolvedStyleData,
} from '@makeswift/controls'

import { responsiveStyle } from '../../../components/utils/responsive-style'

import { borderPropertyDataToStyle } from '../../../css/border'
import { borderRadiusPropertyDataToStyle } from '../../../css/border-radius'
import { lengthPercentageDataToString } from '../../../css/length-percentage'
import { marginPropertyDataToStyle } from '../../../css/margin'
import { paddingPropertyDataToStyle } from '../../../css/padding'
import { Breakpoints } from '../../../state/modules/breakpoints'
import { formatFontFamilyName } from '../../../utils/format-font-family-name'

const defaultMargin = {
  marginTop: 0,
  marginRight: 'auto',
  marginBottom: 0,
  marginLeft: 'auto',
}

const legacyDefaults = {
  padding: {
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
  },
  border: {
    borderTop: '0 solid black',
    borderRight: '0 solid black',
    borderBottom: '0 solid black',
    borderLeft: '0 solid black',
  },
  borderRadius: {
    borderTopLeftRadius: '0',
    borderTopRightRadius: '0',
    borderBottomRightRadius: '0',
    borderBottomLeftRadius: '0',
  },
}

export function styleV1Css(
  breakpoints: Breakpoints,
  style: ResolvedStyleData | undefined,
  properties: StyleProperty[],
  defaultValue?: ResolvedStyleDefaults,
): CSSObject {
  const defaults = defaultValue ?? legacyDefaults
  function inheritSides<T extends Record<string, unknown>>(values?: ResponsiveValue<T>) {
    if (defaultValue == null) return values
    return values?.map(
      override =>
        findBreakpointOverride(breakpoints, values, override.deviceId, shallowMergeFallbacks) ??
        override,
    )
  }

  return {
    ...(properties.includes(Style.Width) && {
      maxWidth: '100%',
    }),
    ...responsiveStyle(
      breakpoints,
      [
        style?.width,
        style?.margin,
        inheritSides(style?.padding),
        inheritSides(style?.border),
        inheritSides(style?.borderRadius),
        style?.textStyle,
      ] as const,
      ([width, margin, padding, border, borderRadius, textStyle]) => ({
        ...(properties.includes(Style.Width) && {
          width: widthToString(width) ?? '100%',
        }),
        ...(properties.includes(Style.Margin) &&
          marginPropertyDataToStyle(margin ?? defaultMargin, defaultMargin)),
        ...(properties.includes(Style.Padding) &&
          paddingPropertyDataToStyle(padding ?? {}, defaults.padding)),
        ...(properties.includes(Style.Border) &&
          borderPropertyDataToStyle(border ?? {}, defaults.border, {
            preserveColor: defaultValue != null,
          })),
        ...(properties.includes(Style.BorderRadius) &&
          borderRadiusPropertyDataToStyle(borderRadius ?? {}, defaults.borderRadius)),
        ...(properties.includes(Style.TextStyle) && {
          ...(textStyle?.fontFamily && {
            fontFamily: formatFontFamilyName(textStyle.fontFamily),
          }),
          ...(textStyle?.letterSpacing && { letterSpacing: textStyle.letterSpacing }),
          ...(textStyle?.fontSize && { fontSize: fontSizeToString(textStyle.fontSize) }),
          ...(textStyle?.fontWeight && { fontWeight: textStyle.fontWeight }),
          textTransform: textStyle?.textTransform ?? [],
          fontStyle: textStyle?.fontStyle ?? [],
        }),
      }),
    ),
  }

  function widthToString(widthProperty: WidthPropertyData | undefined): string | null {
    if (widthProperty == null) return null

    return lengthPercentageDataToString(widthProperty)
  }

  function fontSizeToString(fontSize: NonNullable<FontSizePropertyData>) {
    return `${fontSize.value}${fontSize.unit}`
  }
}
