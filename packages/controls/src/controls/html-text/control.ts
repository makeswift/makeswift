import { type BoxDisplayModel } from '../../common'

import { DefaultControlInstance } from '../instance'

type OnChangeMessage = {
  type: typeof HtmlTextControl.ON_CHANGE
  value: string
}

type SelectMessage = { type: typeof HtmlTextControl.SELECT }

type SwitchToBuildModeMessage = {
  type: typeof HtmlTextControl.SWITCH_TO_BUILD_MODE
}

type ChangeBoxModelsMessage = {
  type: typeof HtmlTextControl.CHANGE_BOX_MODELS
  payload: { boxModels: BoxDisplayModel[] }
}

export type HtmlTextControlMessage =
  | OnChangeMessage
  | SelectMessage
  | SwitchToBuildModeMessage
  | ChangeBoxModelsMessage

export class HtmlTextControl extends DefaultControlInstance<HtmlTextControlMessage> {
  private static readonly messagePrefix =
    'makeswift::controls::unstable-html-text::control-message'

  // HOST -> BUILDER
  static readonly ON_CHANGE = `${this.messagePrefix}::on-change` as const
  static readonly SELECT = `${this.messagePrefix}::select` as const
  static readonly SWITCH_TO_BUILD_MODE =
    `${this.messagePrefix}::switch-to-build-mode` as const
  static readonly CHANGE_BOX_MODELS =
    `${this.messagePrefix}::change-box-models` as const

  /** Values sent by `onChange` that the builder has not yet sent back */
  private pendingChanges: string[] = []

  wasSentByHost(resolvedValue: unknown): boolean {
    const index = this.pendingChanges.findIndex(
      (html) => html === resolvedValue,
    )

    // If the new value was not sent by the host, then clear the pending updates
    this.pendingChanges =
      index === -1 ? [] : this.pendingChanges.slice(index + 1)

    return index !== -1
  }

  onChange(html: string): void {
    this.pendingChanges.push(html)
    this.sendMessage({ type: HtmlTextControl.ON_CHANGE, value: html })
  }

  select(): void {
    this.sendMessage({ type: HtmlTextControl.SELECT })
  }

  switchToBuildMode(): void {
    this.sendMessage({ type: HtmlTextControl.SWITCH_TO_BUILD_MODE })
  }

  /** The boxes of the texts the host edits in place, in the page's coordinates. */
  changeBoxModels(boxModels: BoxDisplayModel[]): void {
    this.sendMessage({
      type: HtmlTextControl.CHANGE_BOX_MODELS,
      payload: { boxModels },
    })
  }
}
