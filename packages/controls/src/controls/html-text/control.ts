import { DefaultControlInstance } from '../instance'

type OnChangeMessage = {
  type: typeof HtmlTextControl.ON_CHANGE
  value: string
}

type SelectMessage = { type: typeof HtmlTextControl.SELECT }

type SwitchToBuildModeMessage = {
  type: typeof HtmlTextControl.SWITCH_TO_BUILD_MODE
}

export type HtmlTextControlMessage =
  | OnChangeMessage
  | SelectMessage
  | SwitchToBuildModeMessage

export class HtmlTextControl extends DefaultControlInstance<HtmlTextControlMessage> {
  private static readonly messagePrefix =
    'makeswift::controls::unstable-html-text::control-message'

  // HOST -> BUILDER
  static readonly ON_CHANGE = `${this.messagePrefix}::on-change` as const
  static readonly SELECT = `${this.messagePrefix}::select` as const
  static readonly SWITCH_TO_BUILD_MODE =
    `${this.messagePrefix}::switch-to-build-mode` as const

  onChange(html: string): void {
    this.sendMessage({ type: HtmlTextControl.ON_CHANGE, value: html })
  }

  select(): void {
    this.sendMessage({ type: HtmlTextControl.SELECT })
  }

  switchToBuildMode(): void {
    this.sendMessage({ type: HtmlTextControl.SWITCH_TO_BUILD_MODE })
  }
}
