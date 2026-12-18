import { match } from 'ts-pattern'
import { z } from 'zod'

import { mapValues } from '../../../lib/functional'
import { StableValue } from '../../../lib/stable-value'
import { safeParse, type ParseResult } from '../../../lib/zod'

import { ControlDataTypeKey, type ResponsiveValue } from '../../../common'
import { responsiveValue } from '../../../common/schema'
import { type CopyContext } from '../../../context'
import { Targets, type IntrospectionTarget } from '../../../introspection'
import {
  copyColorDataV1,
  copyColorDataV2,
  resolveInlineColorData,
  ResourceSchema,
  toColorDataV1,
  toColorDataV2,
  type ResolvedColorData,
  type SwatchColorData,
} from '../../../resources'
import { type ResourceResolver } from '../../../resources/resolver'
import { type DeserializedRecord } from '../../../serialization'
import { type Stylesheet } from '../../../stylesheet'
import { Color } from '../../color'
import {
  ControlDefinition,
  type Resolvable,
  type SchemaType,
} from '../../definition'
import { type ControlInstanceArgs } from '../../instance'
import { ControlDefinitionVisitor } from '../../visitor'

import * as StyleSchema from './schema'
import { StyleControl } from './style-control'
import { type BorderData, type BorderSideDataV2 } from './types'

type Config = z.infer<typeof Definition.schema.config>

type Schema<_C extends Config> = typeof Definition.schema
type DataType<C extends Config> = z.infer<Schema<C>['data']>
type ValueType<C extends Config> = z.infer<Schema<C>['value']>
type LayoutProperty =
  | typeof Definition.Property.Width
  | typeof Definition.Property.Margin
type StyleResult<P extends readonly StyleProperty[]> = P extends readonly [
  infer First,
  ...infer Rest extends StyleProperty[],
]
  ? [First] extends [LayoutProperty]
    ? string
    : StyleResult<Rest>
  : string | undefined

type InstanceType<_C extends Config> = StyleControl

class Definition<
  C extends Config,
  R extends string | undefined,
> extends ControlDefinition<
  typeof Definition.type,
  C,
  DataType<C>,
  ValueType<C>,
  R,
  InstanceType<C>
> {
  private static readonly v1DataType = 'style::v1' as const
  private static readonly dataSignature = {
    v1: { [ControlDataTypeKey]: this.v1DataType },
  } as const

  static readonly type = 'makeswift::controls::style' as const
  static readonly Property = {
    Width: `${this.type}::property::width`,
    Margin: `${this.type}::property::margin`,
    Padding: `${this.type}::property::padding`,
    Border: `${this.type}::property::border`,
    BorderRadius: `${this.type}::property::border-radius`,
    TextStyle: `${this.type}::property::text-style`,
  } as const

  static readonly DefaultProperties = [
    this.Property.Width,
    this.Property.Margin,
  ] as const

  static readonly AllProperties = [
    ...this.DefaultProperties,
    this.Property.Padding,
    this.Property.Border,
    this.Property.BorderRadius,
    this.Property.TextStyle,
  ] as const

  static get schema() {
    const type = z.literal(Definition.type)

    const properties = z.union([
      z.literal(this.Property.Width),
      z.literal(this.Property.Margin),
      z.literal(this.Property.Padding),
      z.literal(this.Property.Border),
      z.literal(this.Property.BorderRadius),
      z.literal(this.Property.TextStyle),
    ])

    const defaults = <C extends z.ZodTypeAny>(color: C) =>
      z.object({
        padding: StyleSchema.padding.optional(),
        border: StyleSchema.borderSchema(color).optional(),
        borderRadius: StyleSchema.borderRadius.optional(),
      })

    const config = z.object({
      properties: z.array(properties),
      defaultValue: defaults(ResourceSchema.colorDataV2).optional(),
    })

    const dataSchema = <C extends z.ZodTypeAny>(color: C) =>
      z.object({
        width: responsiveValue(StyleSchema.width).optional(),
        margin: responsiveValue(StyleSchema.margin).optional(),
        padding: responsiveValue(StyleSchema.padding).optional(),
        border: responsiveValue(StyleSchema.borderSchema(color)).optional(),
        borderRadius: responsiveValue(StyleSchema.borderRadius).optional(),
        textStyle: responsiveValue(StyleSchema.textStyle).optional(),
      })

    const version = z.union([z.literal(1), z.literal(2)]).optional()

    const value = dataSchema(ResourceSchema.colorDataV2)
    const data = z.union([
      // first, as zod would otherwise parse it as v0 data and drop its data type
      value.extend({ [ControlDataTypeKey]: z.literal(this.v1DataType) }),
      dataSchema(ResourceSchema.colorData),
    ])
    const resolvedData = dataSchema(StyleSchema.resolvedBorderColor)
    const resolvedValue = z.string().optional()

    const definition = z.object({
      type,
      config,
      version,
    })

    return {
      type,
      config,
      version,
      definition,
      data,
      resolvedData,
      resolvedDefaults: defaults(StyleSchema.resolvedBorderColor),
      value,
      resolvedValue,
    }
  }

  static deserialize(data: DeserializedRecord): StyleDefinition {
    if (data.type !== Definition.type) {
      throw new Error(
        `Style: expected type ${Definition.type}, got ${data.type}`,
      )
    }

    const { config, version } = Definition.schema.definition.parse(data)
    return new StyleDefinition(config, version)
  }

  constructor(
    config: C,
    readonly version: z.infer<typeof Definition.schema.version>,
  ) {
    super(config)
  }

  get controlType() {
    return Definition.type
  }

  get schema() {
    const { properties } = this.config
    const schema = Definition.schema
    const resolvedValue: SchemaType<string | undefined> =
      this.version !== 2 ||
      properties.includes(Definition.Property.Width) ||
      properties.includes(Definition.Property.Margin)
        ? z.string()
        : schema.resolvedValue

    return {
      ...schema,
      resolvedValue: resolvedValue as SchemaType<R>,
      data: schema.data as SchemaType<DataType<C>>,
      value: schema.value as SchemaType<ValueType<C>>,
    }
  }

  safeParse(data: unknown | undefined): ParseResult<DataType<C> | undefined> {
    return safeParse(this.schema.data, data)
  }

  fromData(data: DataType<C> | undefined): ValueType<C> | undefined {
    return this.toValue(this.schema.data.optional().parse(data))
  }

  private toValue(data: DataType<C> | undefined): ValueType<C> | undefined {
    return match(data)
      .with(undefined, () => undefined)
      .with(
        Definition.dataSignature.v1,
        ({ [ControlDataTypeKey]: _, ...value }) => value,
      )
      .otherwise(({ border, ...v0 }) => ({
        ...v0,
        ...(border && {
          border: mapBorderSides(border, (side) => ({
            ...side,
            color: side.color && toColorDataV2(side.color),
          })),
        }),
      }))
  }

  toData(value: ValueType<C>): DataType<C> {
    return match(this.version)
      .with(1, 2, () => ({ ...Definition.dataSignature.v1, ...value }))
      .with(undefined, () => {
        const { border, ...rest } = value
        return {
          ...rest,
          ...(border && {
            border: mapBorderSides(border, (side) => ({
              ...side,
              color: side.color && toColorDataV1(side.color),
            })),
          }),
        }
      })
      .exhaustive()
  }

  copyData(
    data: DataType<C> | undefined,
    context: CopyContext,
  ): DataType<C> | undefined {
    if (data == null) return data

    return match(data)
      .with(Definition.dataSignature.v1, (v1) => ({
        ...v1,
        border: mapBorderSides(v1.border, (side) =>
          side.color == null
            ? side
            : { ...side, color: copyColorDataV2(side.color, context) },
        ),
      }))
      .otherwise((v0) => ({
        ...v0,
        border: mapBorderSides(v0.border, (side) =>
          side.color == null
            ? side
            : { ...side, color: copyColorDataV1(side.color, context) },
        ),
      }))
  }

  resolveValueFromData(): undefined {
    return undefined
  }

  resolveValue(
    data: DataType<C> | undefined,
    resolver: ResourceResolver,
    stylesheet: Stylesheet,
    control?: InstanceType<C>,
  ): Resolvable<R | undefined> {
    const value = this.toValue(data)
    const { properties } = this.config
    const defaults =
      this.version === 2 ? (this.config.defaultValue ?? {}) : undefined
    const hasBorder = properties.includes(Definition.Property.Border)
    const defaultBorder = hasBorder ? defaults?.border : undefined
    const border = hasBorder ? value?.border : undefined

    const resolvedColors = new Map<
      SwatchColorData,
      Resolvable<ResolvedColorData | undefined>
    >(
      [...borderColors(border, defaultBorder)].flatMap((color) =>
        color.type === 'swatch'
          ? [
              [
                color,
                Color().resolveSwatch(
                  { swatchId: color.swatchId, alpha: color.alpha },
                  resolver,
                ),
              ],
            ]
          : [],
      ),
    )

    const resolveSide = ({ color, ...side }: BorderSideDataV2) => ({
      ...side,
      color:
        color == null
          ? undefined
          : color.type === 'inline'
            ? resolveInlineColorData(color)
            : resolvedColors.get(color)?.readStable(),
    })

    const stableValue = StableValue<R | undefined>({
      name: Definition.type,
      read: () => {
        if (defaults && !hasStyles(properties, value, defaults))
          return undefined

        return stylesheet.defineStyle(
          {
            properties,
            styleData: {
              ...value,
              border: mapBorderSides(border, resolveSide),
            },
            defaultValue: defaults && {
              ...defaults,
              border: defaultBorder && mapSides(defaultBorder, resolveSide),
            },
          },
          (boxModel) => control?.changeBoxModel(boxModel),
        ) as R
      },
      deps: [...resolvedColors.values()],
    })

    return {
      ...stableValue,
      triggerResolve: () =>
        Promise.all(
          [...resolvedColors.values()].map((r) => r.triggerResolve()),
        ),
    }
  }

  createInstance(args: ControlInstanceArgs) {
    return new StyleControl(args)
  }

  accept<R>(visitor: ControlDefinitionVisitor<R>, ...args: unknown[]): R {
    return visitor.visitStyleV1(this, ...args)
  }

  introspect<R>(data: DataType<C> | undefined, target: IntrospectionTarget<R>) {
    if (target.type !== Targets.Swatch.type) return []

    const defaults = this.config.properties.includes(Definition.Property.Border)
      ? this.config.defaultValue?.border
      : undefined
    return [...borderColors(this.toValue(data)?.border, defaults)].flatMap(
      (color) => target.introspect(color),
    )
  }
}

function hasStyles(
  properties: StyleProperty[],
  value: ValueType<Config> | undefined,
  defaults: NonNullable<Config['defaultValue']>,
) {
  const hasSide = (sides: object | undefined) =>
    Object.values(sides ?? {}).some((side) => side != null)
  const hasProperty = (key: keyof typeof defaults) =>
    hasSide(defaults[key]) ||
    value?.[key]?.some((override) => hasSide(override.value))

  return properties.some((property) => {
    switch (property) {
      case Definition.Property.Padding:
        return hasProperty('padding')
      case Definition.Property.Border:
        return hasProperty('border')
      case Definition.Property.BorderRadius:
        return hasProperty('borderRadius')
      case Definition.Property.TextStyle:
        return value?.textStyle?.some(({ value }) =>
          Object.values(value).some((field) =>
            Array.isArray(field) ? field.length > 0 : field != null,
          ),
        )
      case Definition.Property.Width:
      case Definition.Property.Margin:
        return true
    }
  })
}

type ResponsiveBorder<Side> = ResponsiveValue<
  Record<keyof BorderData, Side | null | undefined>
>

function* borderColors(
  border: ValueType<Config>['border'],
  defaults: NonNullable<Config['defaultValue']>['border'],
) {
  for (const sides of [defaults, ...(border ?? []).map(({ value }) => value)]) {
    if (!sides) continue
    for (const side of Object.values(sides)) {
      if (side?.color != null) {
        yield side?.color
      }
    }
  }
}

function mapSides<Side, R>(
  sides: Record<keyof BorderData, Side | null | undefined>,
  callback: (side: Side) => R,
) {
  return mapValues(sides, (side: Side | undefined | null) =>
    side == null ? side : callback(side),
  )
}

function mapBorderSides<Side, R>(
  responsibeBorder: ResponsiveBorder<Side> | undefined,
  callback: (side: Side) => R,
) {
  return responsibeBorder?.map((deviceBorder) => ({
    ...deviceBorder,
    value: mapSides(deviceBorder.value, callback),
  }))
}

export class StyleDefinition<
  C extends Config = Config,
  R extends string | undefined = string | undefined,
> extends Definition<C, R> {}

export type StyleProperty =
  (typeof StyleDefinition.Property)[keyof typeof StyleDefinition.Property]

export type ResolvedStyleData = z.infer<
  StyleDefinition['schema']['resolvedData']
>

export type ResolvedStyleDefaults = z.infer<
  StyleDefinition['schema']['resolvedDefaults']
>

type StyleConfig<P extends readonly StyleProperty[]> = Omit<
  z.input<typeof Definition.schema.config>,
  'properties'
> & { properties: P }

export function Style<
  const P extends readonly StyleProperty[] = [
    typeof Definition.Property.Width,
    typeof Definition.Property.Margin,
  ],
>(config?: StyleConfig<P>): StyleDefinition<Config, StyleResult<P>> {
  const parsed = Definition.schema.config.parse(
    config ?? { properties: StyleDefinition.DefaultProperties },
  )
  const version =
    parsed.properties.length > 0 &&
    parsed.properties.every(
      (property) => property === Style.Width || property === Style.Margin,
    )
      ? 1
      : 2
  return new StyleDefinition<Config, StyleResult<P>>(parsed, version)
}

Style.Default = StyleDefinition.DefaultProperties
Style.All = StyleDefinition.AllProperties
Style.Width = StyleDefinition.Property.Width
Style.Margin = StyleDefinition.Property.Margin
Style.Padding = StyleDefinition.Property.Padding
Style.Border = StyleDefinition.Property.Border
Style.BorderRadius = StyleDefinition.Property.BorderRadius
Style.TextStyle = StyleDefinition.Property.TextStyle
