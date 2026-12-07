import { ReactEditor } from 'slate-react'
import { type BaseEditor, type Editor } from 'slate'

import unhangRange from '../utils/unhangRange'

type Rect = {
  x: number
  y: number
  width: number
  height: number
}

export interface SelectionEditor extends BaseEditor {
  selectionInProgress: boolean
  getSelectionRects(): Rect[] | null
}

// Editor decorator; applied manually to keep the `slate-react` dependency
// out of the plugin definition
export function withSelection(editor: Editor): Editor {
  editor.selectionInProgress = false
  editor.getSelectionRects = () => getSelectionRects(editor)
  return editor
}

function getSelectionRects(editor: Editor): Rect[] | null {
  const { selection } = editor
  if (selection == null) return null

  try {
    // Slate's selection -> DOM node resolution can throw
    const domRange = ReactEditor.toDOMRange(editor, unhangRange(editor, selection))
    if (domRange.collapsed) return []

    const window = ReactEditor.getWindow(editor)
    return [...domRange.getClientRects()].map(({ x, y, width, height }) => ({
      x: x + window.scrollX,
      y: y + window.scrollY,
      width,
      height,
    }))
  } catch (err) {
    console.warn(err)
    return null
  }
}
