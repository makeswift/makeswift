import { Editor, Range, Transforms } from 'slate'
import { Slate } from '@makeswift/controls'

import { EditorUtils } from '../utils/editor'
import { sanitizeFragment } from './utils/sanitizeFragment'

export function withPaste(editor: Editor): Editor {
  // fallback methods: slate's insertFragment, slate-react's insertTextData
  const { insertFragment: baseInsertFragment, insertTextData: baseInsertTextData } = editor

  editor.insertFragment = fragment => baseInsertFragment(sanitizeFragment(fragment))
  editor.insertTextData = data => insertTextDataInListItem(editor, data, baseInsertTextData)

  return editor
}

function insertTextDataInListItem(
  editor: Editor,
  data: DataTransfer,
  baseInsertTextData: (data: DataTransfer) => boolean,
): boolean {
  const text = data.getData('text/plain')
  const { selection } = editor
  if (!text || !selection) return baseInsertTextData(data)

  // Any paste into non-list blocks defaults to slate-react insertTextData method
  const listItem = EditorUtils.getFirstAncestorListItem(editor, Range.start(selection).path)
  if (listItem == null) return baseInsertTextData(data)

  // splits pasted selection into array of lines, accounts for windows, mac, and linux respectively 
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
