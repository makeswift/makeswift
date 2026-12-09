import {
  translatableEntry,
  translatableEntryKey,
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

const none: Entries = []

/**
 * Lists the translatable text in a prop's data as flat, typed entries.
 *
 * Every visit takes `(def, data, key)`, where `key` is the entry key of the
 * data being visited. Each control decides explicitly whether it holds text:
 * a control that adds no entries returns `[]`.
 *
 * Slots return no entries: the elements inside a slot are elements of their
 * own, with their own keys, and are reached by traversing the element tree.
 */
abstract class TranslatableEntriesVisitor extends ControlDefinitionVisitor<Entries> {
  abstract visitRichTextV2(
    def: RichTextDefinition<unknown, any>,
    data: unknown,
    key: string,
  ): Entries

  visitCode(_def: CodeDefinition): Entries {
    return none
  }

  visitCheckbox(_def: CheckboxDefinition): Entries {
    return none
  }

  visitColor(_def: ColorDefinition): Entries {
    return none
  }

  visitCombobox(_def: ComboboxDefinition): Entries {
    return none
  }

  visitFont(_def: FontDefinition): Entries {
    return none
  }

  visitGallery(_def: unstable_GalleryDefinition): Entries {
    return none
  }

  visitGroup(
    def: GroupDefinition,
    data: DataType<GroupDefinition> | undefined,
    key: string,
  ): Entries {
    if (data == null) return none

    const propsData = GroupDefinition.propsData(data)

    return Object.entries(def.propDefs).flatMap(([propName, propDef]) =>
      propDef.accept(
        this,
        propsData[propName],
        translatableEntryKey(key, propName),
      ),
    )
  }

  visitHtmlText(
    def: unstable_HtmlTextDefinition,
    data: DataType<unstable_HtmlTextDefinition> | undefined,
    key: string,
  ): Entries {
    return translatableEntry(key, def.fromData(data), 'html')
  }

  visitIconRadioGroup<C extends IconRadioGroupConfig>(
    _def: IconRadioGroupDefinition<C>,
  ): Entries {
    return none
  }

  visitImage<C extends ImageConfig>(_def: ImageDefinition<C>): Entries {
    return none
  }

  visitLink(_def: LinkDefinition): Entries {
    return none
  }

  visitList(
    def: ListDefinition,
    data: DataType<ListDefinition> | undefined,
    key: string,
  ): Entries {
    if (data == null) return none

    return data.flatMap((item) =>
      def.itemDef.accept(this, item.value, translatableEntryKey(key, item.id)),
    )
  }

  visitNumber(_def: NumberDefinition): Entries {
    return none
  }

  visitSlider(_def: SliderDefinition): Entries {
    return none
  }

  visitRichTextV1(_def: RichTextV1Definition<unknown, any>): Entries {
    return none
  }

  visitSelect<C extends SelectConfig>(_def: SelectDefinition<C>): Entries {
    return none
  }

  visitShape(
    def: ShapeDefinition,
    data: DataType<ShapeDefinition> | undefined,
    key: string,
  ): Entries {
    if (data == null) return none

    return Object.entries(def.keyDefs).flatMap(([propName, propDef]) =>
      propDef.accept(this, data[propName], translatableEntryKey(key, propName)),
    )
  }

  visitSlot<RuntimeNode>(_def: SlotDefinition<RuntimeNode>): Entries {
    return none
  }

  visitStyleV1(_def: StyleDefinition): Entries {
    return none
  }

  visitStyleV2(_def: StyleV2Definition<ControlDefinition, unknown>): Entries {
    return none
  }

  visitTextArea(
    def: TextAreaDefinition,
    data: DataType<TextAreaDefinition> | undefined,
    key: string,
  ): Entries {
    return translatableEntry(key, def.fromData(data), 'plain')
  }

  visitTextInput(
    def: TextInputDefinition,
    data: DataType<TextInputDefinition> | undefined,
    key: string,
  ): Entries {
    return translatableEntry(key, def.fromData(data), 'plain')
  }

  visitTypography(_def: unstable_TypographyDefinition): Entries {
    return none
  }
}

export { TranslatableEntriesVisitor }
