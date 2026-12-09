import {
  type DeserializationPlugin,
  type SerializationPlugin,
  serializeObject,
  type AnyFunction,
} from '@makeswift/controls'

import { getTranslatableContent } from '../translations/get'
import { getTranslatableEntries, mergeTranslatedEntries } from '../translations/entries'
import {
  DescriptorsByComponentType,
  DescriptorsByProp,
} from '../modules/prop-controller-descriptors'

import { deserializeControls } from '../../builder/serialization'
import {
  type SerializedFunction,
  type DeserializedFunction,
} from '../../controls/serialization/message-port/function-serialization'

import { translatableContentSampleElementTree } from './fixtures/translatable-content-sample'
import { getMockedSerializedDescriptorsFromBuilder } from './fixtures/serialized-descriptors-from-builder'

const textElementKey1 = 'd9cb4bc3-9a21-43cc-b300-9aa896c3672d'
const textElementKey2 = '10529c61-6d2c-4724-966a-c8ae579df487'
const buttonReadMoreKey = 'beef2474-13dd-4df5-8b63-89a79b3e59f6'
const buttonBuyNowKey = 'a254c640-ff21-406b-bffc-b9e95157a538'

const messagePortToNoopAsyncFunction: DeserializationPlugin<
  SerializedFunction<AnyFunction>,
  DeserializedFunction<AnyFunction>
> = {
  match: (value: any) => typeof value === 'object' && value?.__serializedType === 'MessagePort',
  deserialize: _value => async (): Promise<undefined> => Promise.resolve(undefined),
}

const serializeMessagePort: SerializationPlugin<any> = {
  match: (value: any) => value instanceof MessagePort,
  serialize: (_value: any) => ({ __serializedType: 'MessagePort' }),
}

const deserializeDescriptors = (
  descriptors: Record<string, Record<string, unknown>>,
): DescriptorsByComponentType => {
  const resolved: DescriptorsByComponentType = new Map()
  for (const [componentType, propSerialized] of Object.entries(descriptors)) {
    resolved.set(
      componentType,
      deserializeControls(propSerialized, {
        plugins: [messagePortToNoopAsyncFunction],
      }) as DescriptorsByProp,
    )
  }
  return resolved
}

function getSerializedDescriptorsFromBuilder(): Record<string, any> {
  const messageChannels: MessageChannel[] = []
  const createMessagePort = () => {
    const messageChannel = new MessageChannel()
    messageChannels.push(messageChannel)
    return messageChannel.port1
  }

  // NOTE: this is mocking the behavior that should happen in the builder to properly serialize the descriptors
  const descriptors = getMockedSerializedDescriptorsFromBuilder(createMessagePort)
  const serializedDescriptors = serializeObject(descriptors, [serializeMessagePort]) as Record<
    string,
    any
  >

  for (const messageChannel of messageChannels) {
    messageChannel.port1.close()
    messageChannel.port2.close()
  }

  return serializedDescriptors
}

describe('getTranslatableContent', () => {
  test('extracts translatable data from an element tree using persisted descriptors', () => {
    const serializedDescriptors = getSerializedDescriptorsFromBuilder()

    const serializedControl =
      serializedDescriptors['./components/Text/index.js'].text.config.plugins[0].control
    expect(serializedControl.getValue.__serializedType).toBe('MessagePort')
    expect(serializedControl.onChange.__serializedType).toBe('MessagePort')

    const result = getTranslatableContent(
      deserializeDescriptors(serializedDescriptors),
      translatableContentSampleElementTree,
    )

    expect(result[`${textElementKey1}:text`]).toBeDefined()
    expect(JSON.stringify(result[`${textElementKey1}:text`])).toContain('D A K A R')

    expect(result[`${textElementKey2}:text`]).toBeDefined()
    expect(JSON.stringify(result[`${textElementKey2}:text`])).toContain(
      'Introducing the New Land Rover Defender Dakar',
    )

    const readMoreData = result[`${buttonReadMoreKey}:children`] as { value?: string } | undefined
    const buyNowData = result[`${buttonBuyNowKey}:children`] as { value?: string } | undefined
    expect(readMoreData).toBeDefined()
    expect(readMoreData?.value).toBe('Read more')
    expect(buyNowData).toBeDefined()
    expect(buyNowData?.value).toBe('Buy now')

    expect(Object.keys(result)).toHaveLength(4)
  })
})

describe('getTranslatableEntries', () => {
  test('extracts flat entries from an element tree using persisted descriptors', () => {
    const descriptors = deserializeDescriptors(getSerializedDescriptorsFromBuilder())

    const entries = getTranslatableEntries(descriptors, translatableContentSampleElementTree)
    const entryProps = new Set(entries.map(({ key }) => key.split('/')[0]))

    expect([...entryProps].sort()).toEqual(
      [
        `${textElementKey1}:text`,
        `${textElementKey2}:text`,
        `${buttonReadMoreKey}:children`,
        `${buttonBuyNowKey}:children`,
      ].sort(),
    )

    expect(entries).toContainEqual({
      key: `${buttonReadMoreKey}:children`,
      text: 'Read more',
      format: 'plain',
    })
    expect(entries).toContainEqual({
      key: `${buttonBuyNowKey}:children`,
      text: 'Buy now',
      format: 'plain',
    })

    const textEntries = entries.filter(({ key }) => key.startsWith(`${textElementKey1}:text/`))
    expect(textEntries.length).toBeGreaterThan(0)
    expect(textEntries.every(({ format }) => format === 'html')).toBe(true)
    expect(textEntries.map(({ text }) => text).join('')).toContain('D A K A R')
  })

  test('merges translated entries back into the element tree', () => {
    const descriptors = deserializeDescriptors(getSerializedDescriptorsFromBuilder())

    const merged = mergeTranslatedEntries(descriptors, translatableContentSampleElementTree, {
      [`${buttonReadMoreKey}:children`]: 'Lire la suite',
    })

    const entries = getTranslatableEntries(descriptors, merged)
    expect(entries).toContainEqual({
      key: `${buttonReadMoreKey}:children`,
      text: 'Lire la suite',
      format: 'plain',
    })
    expect(entries).toContainEqual({
      key: `${buttonBuyNowKey}:children`,
      text: 'Buy now',
      format: 'plain',
    })
  })
})
