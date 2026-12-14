---
'@makeswift/controls': minor
'@makeswift/prop-controllers': minor
'@makeswift/runtime': minor
---

Replace the nested translation API with flat, typed translatable entries.

**Breaking:**

- `@makeswift/runtime/translations`: `getTranslatableContent` and `mergeTranslatedContent` are replaced by `getTranslatableEntries` and `mergeTranslatedEntries`. Entries are `{ key, text, format: 'plain' | 'html' }`, and translations are merged back as a `Record<key, translatedText>`.
- `MakeswiftClient`: `getTranslatableData` and `mergeTranslatedData` are replaced by `getTranslatableEntries` and `mergeTranslatedEntries`.
- `/api/makeswift/translatable-data` now responds with `{ translatableEntries }`, and `/api/makeswift/merge-translated-data` now expects `{ elementTree, translations }`.
- `@makeswift/controls`: removed `getTranslatableData` from control definitions, along with `MergeTranslationsVisitor`, `MergeTranslatableDataContext` and `TranslationDto`.
- `@makeswift/prop-controllers`: removed `mergeGridPropControllerTranslatedData`.

Merging now reaches elements in slots nested inside list and group items, such as table cells. A missing translation keeps its source text without affecting other entries.

The new API is built on translation-agnostic helpers: `CollectDataLeavesVisitor` and `MapDataLeavesVisitor` in `@makeswift/controls` list and replace a control's leaf values by path, and `mapGridPropControllerElements` in `@makeswift/prop-controllers` maps the elements of a legacy grid.
