import { Editor, Range, Transforms } from 'slate'
import { Slate } from '@makeswift/controls'

import { EditorUtils } from '../utils/editor'

export function withPaste(editor: Editor): Editor {
  // saves fallback slate-react function 
  const { insertTextData: defaultInsertTextData } = editor

  editor.insertTextData = data => insertTextDataInListItem(editor, data, defaultInsertTextData)

  return editor
}

function insertTextDataInListItem(
  editor: Editor,
  data: DataTransfer,
  defaultInsertTextData: (data: DataTransfer) => boolean,
): boolean {
  const text = data.getData('text/plain')
  const { selection } = editor
  if (!text || !selection) return defaultInsertTextData(data)

  // Any paste into non-list blocks defaults to slate-react insertTextData method
  const listItem = EditorUtils.getFirstAncestorListItem(editor, Range.start(selection).path)
  if (listItem == null) return defaultInsertTextData(data)

  // splits pasted lines into array, accounting for windows, mac, and linux respectively 
    const lines = text.split(/\r\n|\r|\n/)

  Editor.withoutNormalizing(editor, () => {
    if (Range.isExpanded(selection)) Transforms.delete(editor)

    lines.forEach((line, index) => {
      if (index > 0) {
        // Splits nodes on the slate document to insert values from the lines array
        Transforms.splitNodes(editor, { always: true, match: node => Slate.isListItem(node) })
      }

      if (line.length > 0) editor.insertText(line)
    })
  })

  return true
}
