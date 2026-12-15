import { DefaultControlInstance } from '../instance'

import type { HtmlTextFormatting, SelectionData } from './types'

type OnChangeMessage = {
  type: typeof HtmlTextControl.ON_CHANGE
  value: string
}

// HOST -> BUILDER
type OnSelectionChangeMessage = {
  type: typeof HtmlTextControl.ON_SELECTION_CHANGE
  selection: SelectionData
  appliedFormatting: HtmlTextFormatting[]
}

type SelectMessage = { type: typeof HtmlTextControl.SELECT }

type SwitchToBuildModeMessage = {
  type: typeof HtmlTextControl.SWITCH_TO_BUILD_MODE
}

// BUILDER -> HOST
type ApplyFormattingMessage = {
  type: typeof HtmlTextControl.APPLY_FORMATTING
  formatting: HtmlTextFormatting
}

type ApplyFormattingListener = (formatting: HtmlTextFormatting) => void

export type HtmlTextControlMessage =
  | OnChangeMessage
  | OnSelectionChangeMessage
  | SelectMessage
  | SwitchToBuildModeMessage
  | ApplyFormattingMessage

export class HtmlTextControl extends DefaultControlInstance<HtmlTextControlMessage> {
  private static readonly messagePrefix =
    'makeswift::controls::unstable-html-text::control-message'

  // HOST -> BUILDER
  static readonly ON_CHANGE = `${this.messagePrefix}::on-change` as const
  static readonly ON_SELECTION_CHANGE =
    `${this.messagePrefix}::on-selection-change` as const
  static readonly SELECT = `${this.messagePrefix}::select` as const
  static readonly SWITCH_TO_BUILD_MODE =
    `${this.messagePrefix}::switch-to-build-mode` as const

  // BUILDER -> HOST
  static readonly APPLY_FORMATTING =
    `${this.messagePrefix}::apply-formatting` as const

  private applyFormattingListeners = new Set<ApplyFormattingListener>()

  /** Values sent by `onChange` that the builder has not yet sent back */
  private pendingChanges: string[] = []

  acknowledgePendingChange(resolvedValue: unknown) {
    const index = this.indexOfPendingChange(resolvedValue)

    this.pendingChanges =
      index === -1 ? [] : this.pendingChanges.slice(index + 1)
  }

  isPendingChange(resolvedValue: unknown): boolean {
    return this.indexOfPendingChange(resolvedValue) !== -1
  }

  private indexOfPendingChange(resolvedValue: unknown): number {
    return this.pendingChanges.findIndex((html) => html === resolvedValue)
  }

  onChange(html: string): void {
    this.pendingChanges.push(html)
    this.sendMessage({ type: HtmlTextControl.ON_CHANGE, value: html })
  }

  onSelectionChange(
    selection: SelectionData,
    appliedFormatting: HtmlTextFormatting[],
  ): void {
    this.sendMessage({
      type: HtmlTextControl.ON_SELECTION_CHANGE,
      selection,
      appliedFormatting,
    })
  }

  select(): void {
    this.sendMessage({ type: HtmlTextControl.SELECT })
  }

  switchToBuildMode(): void {
    this.sendMessage({ type: HtmlTextControl.SWITCH_TO_BUILD_MODE })
  }

  recv(message: HtmlTextControlMessage): void {
    switch (message.type) {
      case HtmlTextControl.APPLY_FORMATTING:
        this.applyFormattingListeners.forEach((listener) =>
          listener(message.formatting),
        )
        break
    }
  }

  onApplyFormatting(listener: ApplyFormattingListener): () => void {
    this.applyFormattingListeners.add(listener)
    return () => {
      this.applyFormattingListeners.delete(listener)
    }
  }
}
