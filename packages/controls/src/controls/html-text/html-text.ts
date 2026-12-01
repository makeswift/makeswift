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

import { Code } from '../code'
import { ContextValueSchema } from '../context-value'
import { ControlDefinition, type Resolvable } from '../definition'
import { ControlInstance, type ControlInstanceArgs } from '../instance'
import * as LinkSchema from '../link/schema'
import { TextArea } from '../text-area'
import { ControlDefinitionVisitor } from '../visitor'

const messagePrefix = 'makeswift::controls::unstable-html-text::control-message'

// The schemas are outside the classes so that the types below do not depend on a
// class they parameterize. In a declaration file that cycle resolves to `any`.
const formatsSchema = z.object({
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strikethrough: z.boolean().optional(),
  link: z.union([LinkSchema.link, z.null()]).optional(),
})

/**
 * The formats of a text, or of the part of it that is selected. A format the
 * host's editor does not offer for the text is left out. `link` is `null` where
 * there is no link.
 */
type HtmlTextFormats = z.infer<typeof formatsSchema>

/** A box in the host's document, in the coordinates of the element box models. */
type HtmlTextRect = { x: number; y: number; width: number; height: number }

/**
 * Where the merchant is in the text that the host's editor has open. The fields
 * follow the selection that the rich text editor reports to the builder.
 */
type HtmlTextSelection = {
  /** True while the merchant still drags out the selection. */
  selectionInProgress: boolean
  /** The boxes of the selected range. Empty when the selection is a caret. */
  selectionRects: HtmlTextRect[]
  /** The box of the text that has the selection. */
  textRect: HtmlTextRect
}

type OnChangeMessage = {
  type: typeof HtmlTextControl.ON_CHANGE
  value: string
}

type SelectMessage = { type: typeof HtmlTextControl.SELECT }
type SwitchToBuildModeMessage = {
  type: typeof HtmlTextControl.SWITCH_TO_BUILD_MODE
}

type ChangeFormatsMessage = {
  type: typeof HtmlTextControl.CHANGE_FORMATS
  formats: HtmlTextFormats | null
}

type ChangeSelectionMessage = {
  type: typeof HtmlTextControl.CHANGE_SELECTION
  selection: HtmlTextSelection | null
}

// BUILDER -> HOST
type ApplyFormatsMessage = {
  type: typeof HtmlTextControl.APPLY_FORMATS
  formats: HtmlTextFormats
}

type Message =
  | OnChangeMessage
  | SelectMessage
  | SwitchToBuildModeMessage
  | ChangeFormatsMessage
  | ChangeSelectionMessage
  | ApplyFormatsMessage

/**
 * The host side of an `unstable_HtmlText` value. The host page owns the editor
 * and the element it edits. The control carries the edited HTML to the builder,
 * which saves it, and what the editor asks of the builder while it has focus,
 * with the requests the rich text control uses for the same. Undo and redo are
 * not among them: they are the host editor's own while its text has focus.
 *
 * It also carries formatting between the editor and the builder's text toolbar:
 * the host sends the formats and the selection, and the builder sends back what
 * the merchant sets.
 */
class HtmlTextControl extends ControlInstance<Message> {
  // HOST -> BUILDER
  static readonly ON_CHANGE = `${messagePrefix}::on-change` as const
  static readonly SELECT = `${messagePrefix}::select` as const
  static readonly SWITCH_TO_BUILD_MODE =
    `${messagePrefix}::switch-to-build-mode` as const
  static readonly CHANGE_FORMATS = `${messagePrefix}::change-formats` as const
  static readonly CHANGE_SELECTION =
    `${messagePrefix}::change-selection` as const

  // BUILDER -> HOST
  static readonly APPLY_FORMATS = `${messagePrefix}::apply-formats` as const

  /** What `onChange` sent that the builder has not sent back yet, oldest first. */
  private sent: string[] = []

  private applyFormats: ((formats: HtmlTextFormats) => void) | null = null

  recv(message: Message): void {
    if (message.type === HtmlTextControl.APPLY_FORMATS) {
      this.applyFormats?.(message.formats)
    }
  }

  subscribe(_listener: () => void): () => void {
    return () => {}
  }

  isCompositeProp(): boolean {
    return false
  }

  children(): ControlInstance[] {
    return []
  }

  child(_key: string): ControlInstance | undefined {
    return undefined
  }

  resolvesToRenderableNode(): boolean {
    return false
  }

  wasSentByHost(resolvedValue: unknown): boolean {
    const index = this.sent.findIndex((html) => html === resolvedValue)

    // The builder answers in the order it was sent to, so what was sent before a
    // match will not come. A value that was never sent is the builder's own, and
    // then nothing the page showed before it is the builder's value any more.
    this.sent = index === -1 ? [] : this.sent.slice(index + 1)

    return index !== -1
  }

  onChange(html: string): void {
    this.sent.push(html)
    this.sendMessage({ type: HtmlTextControl.ON_CHANGE, value: html })
  }

  /** Selects the element in the builder, for when the text takes focus. */
  select(): void {
    this.sendMessage({ type: HtmlTextControl.SELECT })
  }

  /** Leaves content mode, for when the merchant presses Escape in the text. */
  switchToBuildMode(): void {
    this.sendMessage({ type: HtmlTextControl.SWITCH_TO_BUILD_MODE })
  }

  /**
   * Tells the builder the formats at the selection of the text the host's editor
   * has open, or `null` when it has none open.
   */
  changeFormats(formats: HtmlTextFormats | null): void {
    this.sendMessage({ type: HtmlTextControl.CHANGE_FORMATS, formats })
  }

  /**
   * Tells the builder where the selection of the open text is, so that it can show
   * its text toolbar there, or `null` when no text is open.
   */
  changeSelection(selection: HtmlTextSelection | null): void {
    this.sendMessage({ type: HtmlTextControl.CHANGE_SELECTION, selection })
  }

  /**
   * Sets what applies the formats the merchant sets in the builder's text toolbar,
   * or `null` when the host's editor has no text open.
   */
  setEditor(applyFormats: ((formats: HtmlTextFormats) => void) | null): void {
    this.applyFormats = applyFormats
  }
}

const type = 'makeswift::controls::unstable-html-text' as const

// The schemas are outside the class so that the types below do not depend on the
// class they parameterize. In a declaration file that cycle resolves to `any`.
const schema = (() => {
  const config = z.object({
    label: z.string().optional(),
    defaultValue: z.string().optional(),
    fallback: z.enum(['hidden', 'text-area', 'code']).optional(),
    provides: ContextValueSchema.provides.optional(),
  })

  const textControlData = z.object({
    [ControlDataTypeKey]: z.enum(AcceptedTextDataTypes),
    value: z.string(),
  })

  return {
    type: z.literal(type),
    config,
    definition: z.object({ type: z.literal(type), config }),
    data: z.union([z.string(), textControlData]),
    formats: formatsSchema,
    value: z.string(),
    resolvedValue: z.string().optional(),
  }
})()

type Config = z.infer<typeof schema.config>
type DataType = z.infer<typeof schema.data>
type ValueType = z.infer<typeof schema.value>
type ResolvedValueType = z.infer<typeof schema.resolvedValue>

/**
 * A string of HTML that an editor the host page provides may edit in place.
 *
 * `fallback` is what the control is where no editor edits it: the field its panel
 * shows (none, a text area, or a code editor), and the data it saves, which is
 * what `TextArea` or `Code` saves. A prop can so change between those controls and
 * this one and keep its content. The default is `text-area`.
 */
class Definition extends ControlDefinition<
  typeof type,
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
    const fallback = this.config.fallback === 'code' ? Code() : TextArea()

    return fallback.toData(value) ?? value
  }

  copyData(
    data: DataType | undefined,
    _context: CopyContext,
  ): DataType | undefined {
    return data
  }

  getTranslatableData(data: DataType | undefined): Data {
    // As `Code`, a code fallback is not translated.
    return this.config.fallback === 'code' ? null : data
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
    return new HtmlTextControl(args as ControlInstanceArgs<Message>)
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
  type HtmlTextFormats as unstable_HtmlTextFormats,
  type HtmlTextRect as unstable_HtmlTextRect,
  type HtmlTextSelection as unstable_HtmlTextSelection,
}
