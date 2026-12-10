import { ControlDataTypeKey, type Data, type Element } from '../../common'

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

export type DataPath = readonly string[]

export type DataLeaf = {
  definition: ControlDefinition
  data: Data
  path: DataPath
}

type DataLeaves = DataLeaf[]

const noLeaves: DataLeaves = []

function leafOf(
  definition: ControlDefinition,
  data: Data | undefined,
  path: DataPath,
): DataLeaves {
  return data == null ? noLeaves : [{ definition, data, path }]
}

function leavesOfKeyedProps(
  visitor: CollectDataLeavesVisitor,
  defs: Record<string, ControlDefinition>,
  propsData: Record<string, Data>,
  path: DataPath,
): DataLeaves {
  return Object.entries(defs).flatMap(([propName, propDef]) =>
    propDef.accept(visitor, propsData[propName], [...path, propName]),
  )
}

class CollectDataLeavesVisitor extends ControlDefinitionVisitor<DataLeaves> {
  visitCode(def: CodeDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitCheckbox(
    def: CheckboxDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitColor(def: ColorDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitCombobox(
    def: ComboboxDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitFont(def: FontDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitGallery(
    def: unstable_GalleryDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitGroup(
    def: GroupDefinition,
    data: DataType<GroupDefinition> | undefined,
    path: DataPath,
  ): DataLeaves {
    if (data == null) return noLeaves

    return leavesOfKeyedProps(
      this,
      def.propDefs,
      GroupDefinition.propsData(data) as Record<string, Data>,
      path,
    )
  }

  visitHtmlText(
    def: unstable_HtmlTextDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitIconRadioGroup<C extends IconRadioGroupConfig>(
    def: IconRadioGroupDefinition<C>,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitImage<C extends ImageConfig>(
    def: ImageDefinition<C>,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitLink(def: LinkDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitList(
    def: ListDefinition,
    data: DataType<ListDefinition> | undefined,
    path: DataPath,
  ): DataLeaves {
    if (data == null) return noLeaves

    return data.flatMap((item) =>
      def.itemDef.accept(this, item.value, [...path, item.id]),
    )
  }

  visitNumber(def: NumberDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitSlider(def: SliderDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitRichTextV1(
    def: RichTextV1Definition<unknown, any>,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitRichTextV2(
    def: RichTextDefinition<unknown, any>,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitSelect<C extends SelectConfig>(
    def: SelectDefinition<C>,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitShape(
    def: ShapeDefinition,
    data: DataType<ShapeDefinition> | undefined,
    path: DataPath,
  ): DataLeaves {
    if (data == null) return noLeaves

    return leavesOfKeyedProps(
      this,
      def.keyDefs,
      data as Record<string, Data>,
      path,
    )
  }

  visitSlot<RuntimeNode>(_def: SlotDefinition<RuntimeNode>): DataLeaves {
    return noLeaves
  }

  visitStyleV1(def: StyleDefinition, data: Data, path: DataPath): DataLeaves {
    return leafOf(def, data, path)
  }

  visitStyleV2(
    def: StyleV2Definition<ControlDefinition, unknown>,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitTextArea(
    def: TextAreaDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitTextInput(
    def: TextInputDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }

  visitTypography(
    def: unstable_TypographyDefinition,
    data: Data,
    path: DataPath,
  ): DataLeaves {
    return leafOf(def, data, path)
  }
}

export type MapDataLeavesContext = {
  mapLeaf: (leaf: DataLeaf) => Data
  mapElement: (element: Element) => Element
}

class MapDataLeavesVisitor extends ControlDefinitionVisitor<Data> {
  constructor(private readonly ctx: MapDataLeavesContext) {
    super()
  }

  private mapLeaf(
    definition: ControlDefinition,
    data: Data | undefined,
    path: DataPath,
  ): Data {
    return data == null ? data : this.ctx.mapLeaf({ definition, data, path })
  }

  private mapKeyedProps(
    defs: Record<string, ControlDefinition>,
    propsData: Record<string, Data>,
    path: DataPath,
  ): Record<string, Data> {
    const mapped: Record<string, Data> = { ...propsData }

    for (const [propName, propDef] of Object.entries(defs)) {
      if (propsData[propName] === undefined) continue
      mapped[propName] = propDef.accept(this, propsData[propName], [
        ...path,
        propName,
      ])
    }

    return mapped
  }

  visitCode(def: CodeDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitCheckbox(def: CheckboxDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitColor(def: ColorDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitCombobox(def: ComboboxDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitFont(def: FontDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitGallery(
    def: unstable_GalleryDefinition,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitGroup(
    def: GroupDefinition,
    data: DataType<GroupDefinition> | undefined,
    path: DataPath,
  ): Data {
    if (data == null) return data

    const mappedProps = this.mapKeyedProps(
      def.propDefs,
      GroupDefinition.propsData(data) as Record<string, Data>,
      path,
    )

    return ControlDataTypeKey in data
      ? { ...data, value: mappedProps }
      : mappedProps
  }

  visitHtmlText(
    def: unstable_HtmlTextDefinition,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitIconRadioGroup<C extends IconRadioGroupConfig>(
    def: IconRadioGroupDefinition<C>,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitImage<C extends ImageConfig>(
    def: ImageDefinition<C>,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitLink(def: LinkDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitList(
    def: ListDefinition,
    data: DataType<ListDefinition> | undefined,
    path: DataPath,
  ): Data {
    if (data == null) return data

    return data.map((item) => ({
      ...item,
      value: def.itemDef.accept(this, item.value, [...path, item.id]),
    }))
  }

  visitNumber(def: NumberDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitSlider(def: SliderDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitRichTextV1(
    def: RichTextV1Definition<unknown, any>,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitRichTextV2(
    def: RichTextDefinition<unknown, any>,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitSelect<C extends SelectConfig>(
    def: SelectDefinition<C>,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitShape(
    def: ShapeDefinition,
    data: DataType<ShapeDefinition> | undefined,
    path: DataPath,
  ): Data {
    if (data == null) return data
    return this.mapKeyedProps(def.keyDefs, data as Record<string, Data>, path)
  }

  visitSlot<RuntimeNode>(
    _def: SlotDefinition<RuntimeNode>,
    data: DataType<SlotDefinition<RuntimeNode>> | undefined,
  ): Data {
    if (data == null) return data
    return {
      ...data,
      elements: data.elements.map((element) => this.ctx.mapElement(element)),
    }
  }

  visitStyleV1(def: StyleDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitStyleV2(
    def: StyleV2Definition<ControlDefinition, unknown>,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }

  visitTextArea(def: TextAreaDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitTextInput(def: TextInputDefinition, data: Data, path: DataPath): Data {
    return this.mapLeaf(def, data, path)
  }

  visitTypography(
    def: unstable_TypographyDefinition,
    data: Data,
    path: DataPath,
  ): Data {
    return this.mapLeaf(def, data, path)
  }
}

export { CollectDataLeavesVisitor, MapDataLeavesVisitor }
