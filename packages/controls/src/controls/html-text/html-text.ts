import { match, P } from 'ts-pattern'
import { z } from 'zod'

import { safeParse, type ParseResult } from '../../lib/zod'

import {
  AcceptedTextDataTypes,
  ControlDataTypeKey,
  type Data,
} from '../../common'
import { type CopyContext } from '../../context'
import { type DeserializedRecord } from '../../serialization'

import { ControlDefinition, type Resolvable } from '../definition'
import { type ControlInstanceArgs } from '../instance'
import { ControlDefinitionVisitor } from '../visitor'

import { HtmlTextControl, type HtmlTextControlMessage } from './control'
import { type HtmlTextFormatting, type SelectionData } from './types'

const type = 'makeswift::controls::unstable-html-text' as const

const configSchema = z.object({
  label: z.string().optional(),
  defaultValue: z.string().optional(),
})

// Accepting text control data allows for seamless migration of
// props previously defined with plain text controls
const textControlDataSchema = z.object({
  [ControlDataTypeKey]: z.enum(AcceptedTextDataTypes),
  value: z.string(),
})

// Defined outside the class: types derived from the class's own static schema
// can resolve to `any` for consumers of the built declarations.
const schema = {
  type: z.literal(type),
  config: configSchema,
  definition: z.object({ type: z.literal(type), config: configSchema }),
  data: z.union([z.string(), textControlDataSchema]),
  /**
   * A plain HTML string to be rendered inline. Valid values include:
   * - `hello`
   * - `hello <strong>world</strong>`
   * - `<p>hello <strong>world</strong></p>`
   */
  value: z.string(),
  resolvedValue: z.string().optional(),
}

type Config = z.infer<typeof schema.config>
type DataType = z.infer<typeof schema.data>
type ValueType = z.infer<typeof schema.value>
type ResolvedValueType = z.infer<typeof schema.resolvedValue>

/**
 * A string of HTML that is edited inline with a host implemented editor
 */
class Definition extends ControlDefinition<
  typeof Definition.type,
  Config,
  DataType,
  ValueType,
  ResolvedValueType,
  HtmlTextControl
> {
  static readonly type = type

  static readonly schema = schema

  static deserialize(data: DeserializedRecord): unstable_HtmlTextDefinition {
    if (data.type !== Definition.type) {
      throw new Error(
        `HtmlText: expected type ${Definition.type}, got ${data.type}`,
      )
    }

    const { config } = Definition.schema.definition.parse(data)

    return new unstable_HtmlTextDefinition(config)
  }

  get controlType() {
    return Definition.type
  }

  get schema() {
    return Definition.schema
  }

  safeParse(data: unknown | undefined): ParseResult<DataType | undefined> {
    return safeParse(this.schema.data, data)
  }

  fromData(data: DataType | undefined): ValueType | undefined {
    return match(data)
      .with(
        { [ControlDataTypeKey]: P.union(...AcceptedTextDataTypes) },
        ({ value }) => value,
      )
      .otherwise((value) => value)
  }

  toData(value: ValueType): DataType {
    return value
  }

  copyData(
    data: DataType | undefined,
    _context: CopyContext,
  ): DataType | undefined {
    return data
  }

  getTranslatableData(data: DataType | undefined): Data {
    return data
  }

  resolveValueFromData(data: DataType | undefined): ResolvedValueType {
    return this.fromData(data) ?? this.config.defaultValue
  }

  resolveValue(data: DataType | undefined): Resolvable<ResolvedValueType> {
    return {
      name: Definition.type,
      readStable: () => this.resolveValueFromData(data),
      subscribe: () => () => {},
      triggerResolve: async () => {},
    }
  }

  createInstance(args: ControlInstanceArgs): HtmlTextControl {
    return new HtmlTextControl(
      args as ControlInstanceArgs<HtmlTextControlMessage>,
    )
  }

  accept<R>(visitor: ControlDefinitionVisitor<R>, ...args: unknown[]): R {
    return visitor.visitHtmlText(this, ...args)
  }
}

export class unstable_HtmlTextDefinition extends Definition {}

export function unstable_HtmlText(
  config: Config = {},
): unstable_HtmlTextDefinition {
  return new unstable_HtmlTextDefinition(config)
}

export {
  HtmlTextControl as unstable_HtmlTextControl,
  type HtmlTextFormatting as unstable_HtmlTextFormatting,
  type SelectionData as unstable_HtmlTextSelection,
}
