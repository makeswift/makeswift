export type BoldFormatting = {
  type: 'bold'
}

export type ItalicFormatting = {
  type: 'italic'
}

export type LinkFormatting = {
  type: 'link'
  href: string
  target?: string
}

export type HtmlTextFormatting =
  | BoldFormatting
  | ItalicFormatting
  | LinkFormatting

/** Page-relative bounding box, in CSS pixels */
export type SelectionRect = {
  top: number
  left: number
  width: number
  height: number
}

export type SelectionData = {
  selectionInProgress: boolean
  /** An empty array corresponds to a collapsed selection (a caret) */
  selectionRects: SelectionRect[]
}
