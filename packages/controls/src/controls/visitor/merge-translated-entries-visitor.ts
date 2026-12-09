import { ControlDataTypeKey, type Data, type Element } from '../../common'
import {
  mergeTranslatedText,
  translatableEntryKey,
  type TranslatedEntries,
} from '../../translations/entries'

import { DataType } from '../associated-types'
import { CheckboxDefinition } from '../checkbox'
import { CodeDefinition } from '../code'
import { ColorDefinition } from '../color'
import { ComboboxDefinition } from '../combobox'
import { ControlDefinition } from '../definition'
import { FontDefinition } from '../font'
import { unstable_GalleryDefinition } from '../gallery'
import { GroupDefinition } from '../group'
import { unstable_HtmlTextDefinition } from '../html-text'
import {
  IconRadioGroupConfig,
  IconRadioGroupDefinition,
} from '../icon-radio-group'
import { ImageConfig, ImageDefinition } from '../image'
import { LinkDefinition } from '../link'
import { ListDefinition } from '../list'
import { NumberDefinition } from '../number'
import { RichTextDefinition, RichTextV1Definition } from '../rich-text'
import { SelectConfig, SelectDefinition } from '../select'
import { ShapeDefinition } from '../shape'
import { SliderDefinition } from '../slider'
import { SlotDefinition } from '../slot'
import { StyleDefinition, StyleV2Definition } from '../style'
import { TextAreaDefinition } from '../text-area'
import { TextInputDefinition } from '../text-input'
import { unstable_TypographyDefinition } from '../typography'

import { ControlDefinitionVisitor } from './definition-visitor'

export type MergeTranslatedEntriesContext = {
  translations: TranslatedEntries
  mergeTranslatedEntries: (element: Element) => Element
}

/**
 * Merges translations, by `TranslatableEntry` key, back into a prop's data.
 *
 * Every visit takes `(def, data, key)` and returns the merged data, keeping the
 * stored shape (versioned wrappers, item ids, props without text). Unlike
 * `MergeTranslationsVisitor`, lists, groups, shapes and slots always descend
 * into their children, even when the prop itself has no translations, so
 * elements nested in slots are always reached. A key with no translation keeps
 * the source text, without affecting its siblings.
 */
abstract class MergeTranslatedEntriesVisitor extends ControlDefinitionVisitor<Data> {
  ctx: MergeTranslatedEntriesContext

  constructor(ctx: MergeTranslatedEntriesContext) {
    super()
    this.ctx = ctx
  }

  abstract visitRichTextV2(
    def: RichTextDefinition<unknown, any>,
    data: unknown,
    key: string,
  ): Data

  private keep(data: Data): Data {
    return data
  }

  private mergeText(data: Data, key: string): Data {
    return mergeTranslatedText(data, key, this.ctx.translations)
  }

  private mergeProps(
    defs: Record<string, ControlDefinition>,
    propsData: Record<string, Data>,
    key: string,
  ): Record<string, Data> {
    const merged: Record<string, Data> = { ...propsData }

    for (const [propName, propDef] of Object.entries(defs)) {
      if (propsData[propName] === undefined) continue
      merged[propName] = propDef.accept(
        this,
        propsData[propName],
        translatableEntryKey(key, propName),
      )
    }

    return merged
  }

  visitCode(
    _def: CodeDefinition,
    data: DataType<CodeDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitCheckbox(
    _def: CheckboxDefinition,
    data: DataType<CheckboxDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitColor(
    _def: ColorDefinition,
    data: DataType<ColorDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitCombobox(
    _def: ComboboxDefinition,
    data: DataType<ComboboxDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitFont(
    _def: FontDefinition,
    data: DataType<FontDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitGallery(
    _def: unstable_GalleryDefinition,
    data: DataType<unstable_GalleryDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitGroup(
    def: GroupDefinition,
    data: DataType<GroupDefinition> | undefined,
    key: string,
  ): Data {
    if (data == null) return data

    const mergedProps = this.mergeProps(
      def.propDefs,
      GroupDefinition.propsData(data) as Record<string, Data>,
      key,
    )

    return ControlDataTypeKey in data
      ? { ...data, value: mergedProps }
      : mergedProps
  }

  visitHtmlText(
    _def: unstable_HtmlTextDefinition,
    data: DataType<unstable_HtmlTextDefinition> | undefined,
    key: string,
  ): Data {
    return this.mergeText(data, key)
  }

  visitIconRadioGroup<C extends IconRadioGroupConfig>(
    _def: IconRadioGroupDefinition<C>,
    data: DataType<IconRadioGroupDefinition<C>> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitImage<C extends ImageConfig>(
    _def: ImageDefinition<C>,
    data: DataType<ImageDefinition<C>> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitLink(
    _def: LinkDefinition,
    data: DataType<LinkDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitList(
    def: ListDefinition,
    data: DataType<ListDefinition> | undefined,
    key: string,
  ): Data {
    if (data == null) return data

    return data.map((item) => ({
      ...item,
      value: def.itemDef.accept(
        this,
        item.value,
        translatableEntryKey(key, item.id),
      ),
    }))
  }

  visitNumber(
    _def: NumberDefinition,
    data: DataType<NumberDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitSlider(
    _def: SliderDefinition,
    data: DataType<SliderDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitRichTextV1(
    _def: RichTextV1Definition<unknown, any>,
    data: DataType<RichTextV1Definition<unknown, any>> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitSelect<C extends SelectConfig>(
    _def: SelectDefinition<C>,
    data: DataType<SelectDefinition<C>> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitShape(
    def: ShapeDefinition,
    data: DataType<ShapeDefinition> | undefined,
    key: string,
  ): Data {
    if (data == null) return data
    return this.mergeProps(def.keyDefs, data as Record<string, Data>, key)
  }

  visitSlot<RuntimeNode>(
    _def: SlotDefinition<RuntimeNode>,
    data: DataType<SlotDefinition<RuntimeNode>> | undefined,
  ): Data {
    if (data == null) return data
    return {
      ...data,
      elements: data.elements.map((element) =>
        this.ctx.mergeTranslatedEntries(element),
      ),
    }
  }

  visitStyleV1(
    _def: StyleDefinition,
    data: DataType<StyleDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitStyleV2(
    _def: StyleV2Definition<ControlDefinition, unknown>,
    data: DataType<StyleV2Definition<ControlDefinition, unknown>> | undefined,
  ): Data {
    return this.keep(data)
  }

  visitTextArea(
    _def: TextAreaDefinition,
    data: DataType<TextAreaDefinition> | undefined,
    key: string,
  ): Data {
    return this.mergeText(data, key)
  }

  visitTextInput(
    _def: TextInputDefinition,
    data: DataType<TextInputDefinition> | undefined,
    key: string,
  ): Data {
    return this.mergeText(data, key)
  }

  visitTypography(
    _def: unstable_TypographyDefinition,
    data: DataType<unstable_TypographyDefinition> | undefined,
  ): Data {
    return this.keep(data)
  }
}

export { MergeTranslatedEntriesVisitor }
