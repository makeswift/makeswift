import { type Node } from 'slate'
import { Slate } from '@makeswift/controls'

// Repairs broken list shapes in a pasted fragment before using Slate insert
export function sanitizeFragment(fragment: Node[]): Node[] {
  return wrapRootListItems(fragment.map(sanitizeRootNode))
}

// edge case: list-item-child with no list-item parent node, runs on each root level node in fragment
function sanitizeRootNode(node: Node): Node {
  if (Slate.isListItemChild(node)) return { ...node, type: Slate.BlockType.Paragraph }
  if (Slate.isList(node)) return sanitizeList(node)

  return node
}

// edge case: a list with no children blocks (ie list types without a list-item block before text node)
// additionally breaks li containing multiple lic nodes into multiple li nodes with one text lic per li
function sanitizeList(list: Slate.ListElement): Slate.Block {
  if (!list.children.some(child => Slate.isBlock(child))) {
    return { ...list, type: Slate.BlockType.Paragraph }
  }

  const children = list.children.flatMap(
    (child): Slate.Children => (Slate.isListItem(child) ? splitListItem(child) : [child]),
  )

  return { ...list, children }
}

//  converts list-items containing multiple list-item-children into multiple li nodes with one text lic per li
//  // Nested lists and other non-lic children fall under the last lines list-item
function splitListItem(item: Slate.ListItemElement): Slate.ListItemElement[] {
  const children = item.children.map(child => (Slate.isList(child) ? sanitizeList(child) : child))

  const lines = children.filter(child => Slate.isListItemChild(child))
  const rest = children.filter(child => !Slate.isListItemChild(child))

  if (lines.length <= 1) return [{ ...item, children }]

  return lines.map((line, index) => ({
    ...item,
    children: index === lines.length - 1 ? [line, ...rest] : [line],
  }))
}

// edge case: list-item nodes with no list parent, each run of them is wrapped in one bullet list
function wrapRootListItems(nodes: Node[]): Node[] {
  const result: Node[] = []
  let list: Slate.UnorderedListElement | null = null

  for (const node of nodes) {
    if (!Slate.isListItem(node)) {
      list = null
      result.push(node)
      continue
    }

    if (list == null) {
      list = { type: Slate.BlockType.UnorderedList, children: [] }
      result.push(list)
    }

    list.children.push(...splitListItem(node))
  }

  return result
}
