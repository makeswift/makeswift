---
'@makeswift/controls': minor
'@makeswift/prop-controllers': patch
'@makeswift/runtime': minor
---

Add `getTranslatableEntries` and `mergeTranslatedEntries` to `@makeswift/runtime/translations`. They list translatable text as flat entries (`{ key, text, format: 'plain' | 'html' }`) and merge translations back by key, instead of returning nested data whose shape depends on each control. Merging reaches elements in slots nested inside list and group items, such as table cells, and a missing translation keeps its source text without affecting other entries. `getTranslatableContent` and `mergeTranslatedContent` are unchanged.

Both are built on new translation-agnostic helpers: `CollectDataLeavesVisitor` and `MapDataLeavesVisitor` in `@makeswift/controls` list and replace a control's leaf values by path, and `mapGridPropControllerElements` in `@makeswift/prop-controllers` maps the elements of a legacy grid.
