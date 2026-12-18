import { Style, StyleDefinition } from '../../../../../controls'
import { testPageControlPropRendering } from '../page-control-prop-rendering'
import {
  value,
  valueWithFontFamily,
  valueWithCSSVariableFontFamily,
  registerComponents,
} from './fixtures'

test(`renders a style`, async () => {
  await testPageControlPropRendering(Style(), {
    value,
    registerComponents,
  })
})

test(`renders a style with fontFamily`, async () => {
  await testPageControlPropRendering(Style({ properties: Style.All }), {
    value: valueWithFontFamily,
    registerComponents,
  })
})

test(`renders a style with CSS variable fontFamily`, async () => {
  await testPageControlPropRendering(Style({ properties: Style.All }), {
    value: valueWithCSSVariableFontFamily,
    registerComponents,
  })
})

test('leaves untouched box styles to the component', async () => {
  const style = Style({ properties: [Style.Padding, Style.Border, Style.BorderRadius] })

  await testPageControlPropRendering(style, { value: undefined })
})

test('only emits a mobile override for the edited side', async () => {
  const style = Style({ properties: [Style.Padding, Style.Border, Style.BorderRadius] })

  await testPageControlPropRendering(style, {
    value: {
      padding: [
        {
          deviceId: 'mobile',
          value: {
            paddingTop: null,
            paddingBottom: null,
            paddingLeft: { value: 12, unit: 'px' },
            paddingRight: null,
          },
        },
      ],
    },
  })
})

test('applies partial defaults per breakpoint and respects explicit zero', async () => {
  const style = Style({
    properties: [Style.Padding, Style.Border, Style.BorderRadius],
    defaultValue: {
      padding: { paddingLeft: { value: 16, unit: 'px' }, paddingTop: { value: 8, unit: 'px' } },
      border: {
        borderBottom: {
          width: 2,
          style: 'solid',
          color: { type: 'inline', hue: 0, saturation: 100, lightness: 50, alpha: 1 },
        },
      },
      borderRadius: { borderTopRightRadius: { value: 50, unit: '%' } },
    },
  })

  await testPageControlPropRendering(style, {
    value: {
      padding: [
        {
          deviceId: 'tablet',
          value: {
            paddingTop: null,
            paddingBottom: null,
            paddingLeft: { value: 0, unit: 'px' },
            paddingRight: null,
          },
        },
      ],
    },
  })
})

test.each([undefined, 1] as const)(
  'preserves the implicit resets of version %s definitions',
  async version => {
    const style = new StyleDefinition(
      { properties: [Style.Padding, Style.Border, Style.BorderRadius] },
      version,
    )

    await testPageControlPropRendering(style, { value: undefined })
  },
)
