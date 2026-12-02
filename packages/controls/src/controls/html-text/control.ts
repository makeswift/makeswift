import { DefaultControlInstance } from '../instance'

type OnChangeMessage = {
  type: typeof HtmlTextControl.ON_CHANGE
  value: string
}

export type HtmlTextControlMessage = OnChangeMessage

export class HtmlTextControl extends DefaultControlInstance<HtmlTextControlMessage> {
  private static readonly messagePrefix =
    'makeswift::controls::unstable-html-text::control-message'

  // HOST -> BUILDER
  static readonly ON_CHANGE = `${this.messagePrefix}::on-change` as const

  onChange(html: string): void {
    this.sendMessage({ type: HtmlTextControl.ON_CHANGE, value: html })
  }
}
