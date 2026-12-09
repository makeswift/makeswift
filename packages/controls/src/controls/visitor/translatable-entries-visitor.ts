import {
  entriesForText,
  nestedEntryKey,
  type TranslatableEntry,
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

type Entries = TranslatableEntry[]

const noEntries: Entries = []

abstract class TranslatableEntriesVisitor extends ControlDefinitionVisitor<Entries> {
  abstract visitRichTextV2(
    def: RichTextDefinition<unknown, any>,
    data: unknown,
    key: string,
  ): Entries

  visitCode(_def: CodeDefinition): Entries {
    return noEntries
  }

  visitCheckbox(_def: CheckboxDefinition): Entries {
    return noEntries
  }

  visitColor(_def: ColorDefinition): Entries {
    return noEntries
  }

  visitCombobox(_def: ComboboxDefinition): Entries {
    return noEntries
  }

  visitFont(_def: FontDefinition): Entries {
    return noEntries
  }

  visitGallery(_def: unstable_GalleryDefinition): Entries {
    return noEntries
  }

  visitGroup(
    def: GroupDefinition,
    data: DataType<GroupDefinition> | undefined,
    key: string,
  ): Entries {
    if (data == null) return noEntries

    const propsData = GroupDefinition.propsData(data)

    return Object.entries(def.propDefs).flatMap(([propName, propDef]) =>
      propDef.accept(this, propsData[propName], nestedEntryKey(key, propName)),
    )
  }

  visitHtmlText(
    def: unstable_HtmlTextDefinition,
    data: DataType<unstable_HtmlTextDefinition> | undefined,
    key: string,
  ): Entries {
    return entriesForText(key, def.fromData(data), 'html')
  }

  visitIconRadioGroup<C extends IconRadioGroupConfig>(
    _def: IconRadioGroupDefinition<C>,
  ): Entries {
    return noEntries
  }

  visitImage<C extends ImageConfig>(_def: ImageDefinition<C>): Entries {
    return noEntries
  }

  visitLink(_def: LinkDefinition): Entries {
    return noEntries
  }

  visitList(
    def: ListDefinition,
    data: DataType<ListDefinition> | undefined,
    key: string,
  ): Entries {
    if (data == null) return noEntries

    return data.flatMap((item) =>
      def.itemDef.accept(this, item.value, nestedEntryKey(key, item.id)),
    )
  }

  visitNumber(_def: NumberDefinition): Entries {
    return noEntries
  }

  visitSlider(_def: SliderDefinition): Entries {
    return noEntries
  }

  visitRichTextV1(_def: RichTextV1Definition<unknown, any>): Entries {
    return noEntries
  }

  visitSelect<C extends SelectConfig>(_def: SelectDefinition<C>): Entries {
    return noEntries
  }

  visitShape(
    def: ShapeDefinition,
    data: DataType<ShapeDefinition> | undefined,
    key: string,
  ): Entries {
    if (data == null) return noEntries

    return Object.entries(def.keyDefs).flatMap(([propName, propDef]) =>
      propDef.accept(this, data[propName], nestedEntryKey(key, propName)),
    )
  }

  visitSlot<RuntimeNode>(_def: SlotDefinition<RuntimeNode>): Entries {
    return noEntries
  }

  visitStyleV1(_def: StyleDefinition): Entries {
    return noEntries
  }

  visitStyleV2(_def: StyleV2Definition<ControlDefinition, unknown>): Entries {
    return noEntries
  }

  visitTextArea(
    def: TextAreaDefinition,
    data: DataType<TextAreaDefinition> | undefined,
    key: string,
  ): Entries {
    return entriesForText(key, def.fromData(data), 'plain')
  }

  visitTextInput(
    def: TextInputDefinition,
    data: DataType<TextInputDefinition> | undefined,
    key: string,
  ): Entries {
    return entriesForText(key, def.fromData(data), 'plain')
  }

  visitTypography(_def: unstable_TypographyDefinition): Entries {
    return noEntries
  }
}

export { TranslatableEntriesVisitor }
