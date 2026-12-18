---
'@makeswift/controls': minor
'@makeswift/runtime': minor
---

Add optional `defaultValue` to `Style` for padding, border, and border radius. Supply only the sides and corners you want to override.

```ts
Style({
  properties: [Style.Padding, Style.Border, Style.BorderRadius],
  defaultValue: {
    padding: { paddingTop: { value: 16, unit: 'px' } },
    border: { borderBottom: { width: 1, style: 'solid' } },
    borderRadius: { borderTopLeftRadius: { value: 8, unit: 'px' } },
  },
})
```

The editor displays measured padding, borders, and corner radii for unset values. These measurements follow the component’s CSS, including container queries, without being saved as overrides.

Before an edit, the editor measures the component root. Pass the Style class to the root for accurate initial measurements. If the class targets a descendant, the editor can only measure that descendant once the class exists.

### Breaking changes when upgrading

Registrations created with the new runtime stop resetting unset sides and corners to zero. An untouched control with only these properties resolves to `undefined`. Make the component's class name optional and supply explicit zero defaults wherever a reset is needed. Clearing an edit restores its configured default or the component's CSS. Width and margin keep their existing defaults.

Previously serialized definitions keep their implicit resets. The format of saved page data is unchanged.

For example, to retain a zero reset for padding, pass all four sides explicitly.

```ts
const zero = { value: 0, unit: 'px' } as const
Style({
  properties: [Style.Padding],
  defaultValue: {
    padding: {
      paddingTop: zero,
      paddingRight: zero,
      paddingBottom: zero,
      paddingLeft: zero,
    },
  },
})
```

This release requires a builder that supports version 2 Style definitions.
