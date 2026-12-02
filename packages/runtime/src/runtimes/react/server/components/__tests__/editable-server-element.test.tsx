/** @jest-environment jsdom */

import { type ReactNode, act } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { type Operation, type ReadOnlySnapshot } from 'ot-json0'

import { type ControlDefinition, type Data } from '@makeswift/controls'

import {
  Slot,
  TextInput,
  List,
  Group,
  unstable_HtmlText,
  unstable_HtmlTextControl,
} from '../../../../../controls'
import { TestWorkingSiteVersion } from '../../../../../testing/fixtures/site-version'
import { expectReadWriteState } from '../../../../../testing/read-write-state'
import { changeDocument, setBuilderEditMode } from '../../../../../state/host-api'
import { BuilderEditMode } from '../../../../../state/modules/builder-edit-mode'
import { createBaseDocument, type ElementData } from '../../../../../state/read-only-state'
import {
  getPropControllers,
  getResolvedValueOverride,
  hasResolvedValueOverride,
} from '../../../../../state/read-write-state'
import { registerDocument } from '../../../../../state/shared-api'
import { setResolvedValueOverride } from '../../../../../state/actions/internal/read-write-actions'

import { Document } from '../../../components/Document'
import { FrameworkContextProvider } from '../../../components/framework-context'

import { createDeferred } from '../../../../../utils/deferred'

import { createReactRuntime, ReactProvider } from '../../../testing'

import { ServerElementsCache } from '../server-elements-cache'

jest.mock('../../../../../state/builder-api/proxy', () => ({
  BuilderAPIProxy: jest.fn(() => ({
    setup: () => () => {},
    execute: jest.fn(),
  })),
}))

const elementKey = 'test-element-key'
const documentKey = 'test-document-key'
const componentType = 'TestComponent'
const instanceKey = (propPath: string) => ({ elementKey, propPath })

const createFixtures = async ({
  propDefs,
  propsData,
  serverNode = <div>Initial server render</div>,
}: {
  propDefs: Record<string, ControlDefinition>
  propsData: Record<string, Data>
  serverNode?: ReactNode
}) => {
  const runtime = createReactRuntime({ env: 'rsc' })
  runtime.registerComponent(() => null, {
    type: componentType,
    label: 'Test server component',
    server: true,
    props: propDefs,
  })

  const store = runtime.getOrCreateStore({
    siteVersion: TestWorkingSiteVersion,
    locale: undefined,
  })

  const initialElementData: ElementData = {
    key: elementKey,
    type: componentType,
    props: propsData,
  }

  const document = createBaseDocument(documentKey, initialElementData, null)
  store.dispatch(registerDocument(document))

  const renderRSCElement = jest.fn<Promise<ReactNode>, [unknown]>()

  render(
    <ReactProvider runtime={runtime} siteVersion={TestWorkingSiteVersion}>
      <FrameworkContextProvider value={{ renderRSCElement }}>
        <ServerElementsCache value={new Map([[elementKey, serverNode]])}>
          <Document document={document} />
        </ServerElementsCache>
      </FrameworkContextProvider>
    </ReactProvider>,
  )

  await waitFor(() => {
    const state = store.getState()
    expectReadWriteState(state)
    expect(getPropControllers(state, { documentKey, elementKey })).not.toBeNull()
  })

  return { renderRSCElement, store }
}

const updateProp = (propName: string, oldValue: Data, newValue: Data): Operation => [
  { p: ['props', propName], od: oldValue as ReadOnlySnapshot, oi: newValue as ReadOnlySnapshot },
]

describe('EditableServerElement', () => {
  test('existing ReactNode prop is updated through a client override', async () => {
    const initialProp = { columns: [], elements: [] }
    const { renderRSCElement, store } = await createFixtures({
      propDefs: { content: Slot() },
      propsData: {
        content: initialProp,
      },
    })

    const updatedProp = {
      ...initialProp,
      elements: [{ key: '1', type: 'component', props: {} }],
    }

    act(() => {
      store.dispatch(changeDocument(documentKey, updateProp('content', initialProp, updatedProp)))
    })

    await waitFor(() => {
      const state = store.getState()
      expectReadWriteState(state)
      expect(hasResolvedValueOverride(state, documentKey, instanceKey('content'))).toBe(true)
    })

    expect(renderRSCElement).not.toHaveBeenCalled()
  })

  test('existing nested ReactNode prop is updated through a client override', async () => {
    const group = Group({ props: { slot: Slot(), title: TextInput() } })
    const initialProp = { slot: { columns: [], elements: [] }, title: 'Before' }
    const initialData = group.toData(initialProp)

    const { renderRSCElement, store } = await createFixtures({
      propDefs: { content: group },
      propsData: { content: initialData },
    })

    const updatedProp = {
      ...initialProp,
      slot: {
        columns: [],
        elements: [{ key: '1', type: 'component', props: {} }],
      },
    }

    const updatedData = group.toData(updatedProp)

    act(() => {
      store.dispatch(changeDocument(documentKey, updateProp('content', initialData, updatedData)))
    })

    await waitFor(() => {
      const state = store.getState()
      expectReadWriteState(state)
      expect(hasResolvedValueOverride(state, documentKey, instanceKey('content'))).toBe(false)
      expect(hasResolvedValueOverride(state, documentKey, instanceKey('content.slot'))).toBe(true)
    })

    expect(renderRSCElement).not.toHaveBeenCalled()
  })

  test('a new ReactNode prop triggers a server refresh', async () => {
    const list = List({ type: Slot() })
    const initialProp = [{ columns: [], elements: [] }]
    const initialData = list.toData(initialProp)

    const { renderRSCElement, store } = await createFixtures({
      propDefs: { content: list },
      propsData: {
        content: initialData,
      },
    })

    renderRSCElement.mockResolvedValue(<div>Refreshed server render</div>)

    const updatedProp = [...initialProp, { columns: [], elements: [] }]
    const updatedData = list.toData(updatedProp)

    act(() => {
      store.dispatch(changeDocument(documentKey, updateProp('content', initialData, updatedData)))
    })

    await screen.findByText('Refreshed server render')

    expect(renderRSCElement).toHaveBeenCalledWith(
      expect.objectContaining({
        elementData: { key: elementKey, type: componentType, props: { content: updatedData } },
        documentContext: { key: documentKey, locale: undefined },
      }),
    )

    await waitFor(() => {
      const state = store.getState()
      expectReadWriteState(state)
      expect(hasResolvedValueOverride(state, documentKey, instanceKey('title'))).toBe(false)
    })
  })

  test('refreshes the server element when a non-ReactNode prop changes', async () => {
    const { renderRSCElement, store } = await createFixtures({
      propDefs: { title: TextInput() },
      propsData: { title: 'Before' },
    })

    renderRSCElement.mockResolvedValue(<div>Refreshed server render</div>)

    act(() => {
      store.dispatch(
        setResolvedValueOverride({
          documentKey,
          instanceKey: instanceKey('title'),
          value: 'stale override',
        }),
      )

      store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'After')))
    })

    await screen.findByText('Refreshed server render')

    expect(renderRSCElement).toHaveBeenCalledWith(
      expect.objectContaining({
        elementData: { key: elementKey, type: componentType, props: { title: 'After' } },
        documentContext: { key: documentKey, locale: undefined },
      }),
    )

    await waitFor(() => {
      const state = store.getState()
      expectReadWriteState(state)
      expect(hasResolvedValueOverride(state, documentKey, instanceKey('title'))).toBe(false)
    })
  })

  test('refreshes the server element when a nested non-ReactNode prop changes', async () => {
    const group = Group({ props: { slot: Slot(), title: TextInput() } })
    const initialProp = { slot: { columns: [], elements: [] }, title: 'Before' }
    const initialData = group.toData(initialProp)

    const { renderRSCElement, store } = await createFixtures({
      propDefs: { content: group },
      propsData: { content: initialData },
    })

    const updatedProp = {
      ...initialProp,
      title: 'After',
    }

    renderRSCElement.mockResolvedValue(<div>Refreshed server render</div>)

    const updatedData = group.toData(updatedProp)

    act(() => {
      store.dispatch(changeDocument(documentKey, updateProp('content', initialData, updatedData)))
    })

    await screen.findByText('Refreshed server render')

    expect(renderRSCElement).toHaveBeenCalledWith(
      expect.objectContaining({
        elementData: { key: elementKey, type: componentType, props: { content: updatedData } },
        documentContext: { key: documentKey, locale: undefined },
      }),
    )

    await waitFor(() => {
      const state = store.getState()
      expectReadWriteState(state)
      expect(hasResolvedValueOverride(state, documentKey, instanceKey('title'))).toBe(false)
    })
  })

  test.each([
    { hasExistingOverride: false, scenario: 'created' },
    { hasExistingOverride: true, scenario: 'updated' },
  ])('preserves an override $scenario during a refresh', async ({ hasExistingOverride }) => {
    // start with a server component with an empty content slot
    const initialContent = { columns: [], elements: [] }
    const { renderRSCElement, store } = await createFixtures({
      propDefs: { title: TextInput(), content: Slot() },
      propsData: { title: 'Before', content: initialContent },
    })

    // deferred server refresh response to simulate long-running server refresh
    const response = createDeferred<ReactNode>()
    renderRSCElement.mockReturnValueOnce(response.promise)

    act(() => {
      if (hasExistingOverride) {
        // for the "updated" case, emulate an earlier content edit (an override that
        // already exists)
        store.dispatch(
          setResolvedValueOverride({
            documentKey,
            instanceKey: instanceKey('content'),
            value: <div>Previous override</div>,
          }),
        )
      }

      // update the title; this starts our long-running server refresh
      store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'After')))
    })

    // make sure the title refresh is in flight
    await waitFor(() => expect(renderRSCElement).toHaveBeenCalledTimes(1))

    // simulate adding a child to the slot before the refresh finishes
    const newContent = {
      ...initialContent,
      elements: [{ key: 'new-child', type: 'component', props: {} }],
    }

    act(() => {
      store.dispatch(changeDocument(documentKey, updateProp('content', initialContent, newContent)))
    })

    // the slot edit should be reflected immediately through a client override
    await waitFor(() => {
      const state = store.getState()
      expectReadWriteState(state)
      const override = getResolvedValueOverride(state, documentKey, instanceKey('content'))
      expect(override).toEqual(
        expect.objectContaining({ props: expect.objectContaining({ data: newContent }) }),
      )
    })

    // make sure there was no new server refresh
    expect(renderRSCElement).toHaveBeenCalledTimes(1)

    // retrieve the override so we can verify that the pending title refresh does not remove it
    const state = store.getState()
    expectReadWriteState(state)
    const override = getResolvedValueOverride(state, documentKey, instanceKey('content'))

    // trigger finishing the title update refresh that has the old slot content
    await act(async () => {
      response.resolve(<div>Title: After; content children: {initialContent.elements.length}</div>)
    })

    // wait until React commits it
    await screen.findByText('Title: After; content children: 0')

    // the newer slot override must remain after the older server response is committed
    const refreshedState = store.getState()
    expectReadWriteState(refreshedState)
    expect(getResolvedValueOverride(refreshedState, documentKey, instanceKey('content'))).toBe(
      override,
    )
  })

  describe('a prop that the host edits in place', () => {
    const createTextFixtures = async () => {
      const fixtures = await createFixtures({
        propDefs: { title: unstable_HtmlText(), color: TextInput() },
        propsData: { title: 'Before', color: 'red' },
      })
      const state = fixtures.store.getState()
      expectReadWriteState(state)
      const control = getPropControllers(state, { documentKey, elementKey })?.title

      if (!(control instanceof unstable_HtmlTextControl)) {
        throw new Error('The title has no HtmlText control instance')
      }

      fixtures.renderRSCElement.mockResolvedValue(<div>Refreshed server render</div>)

      return { ...fixtures, control }
    }

    const settle = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)))

    test('is not refreshed in content mode for a value the host sent', async () => {
      const { renderRSCElement, store, control } = await createTextFixtures()

      act(() => {
        store.dispatch(setBuilderEditMode(BuilderEditMode.CONTENT))
      })
      act(() => {
        control.onChange('Typed')
        store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'Typed')))
      })
      await settle()

      expect(renderRSCElement).not.toHaveBeenCalled()
      expect(screen.getByText('Initial server render')).toBeTruthy()
    })

    test('is refreshed once when content mode ends', async () => {
      const { renderRSCElement, store, control } = await createTextFixtures()

      act(() => {
        store.dispatch(setBuilderEditMode(BuilderEditMode.CONTENT))
      })
      act(() => {
        control.onChange('Typed')
        store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'Typed')))
      })
      await settle()
      act(() => {
        store.dispatch(setBuilderEditMode(BuilderEditMode.BUILD))
      })

      await screen.findByText('Refreshed server render')

      expect(renderRSCElement).toHaveBeenCalledTimes(1)
      expect(renderRSCElement).toHaveBeenCalledWith(
        expect.objectContaining({
          elementData: {
            key: elementKey,
            type: componentType,
            props: { title: 'Typed', color: 'red' },
          },
        }),
      )
    })

    test('is refreshed in content mode for a value the host did not send', async () => {
      const { renderRSCElement, store } = await createTextFixtures()

      act(() => {
        store.dispatch(setBuilderEditMode(BuilderEditMode.CONTENT))
      })
      act(() => {
        store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'From the panel')))
      })

      await screen.findByText('Refreshed server render')

      expect(renderRSCElement).toHaveBeenCalledTimes(1)
    })

    test('is refreshed for a value the host sent when another prop changes with it', async () => {
      const { renderRSCElement, store, control } = await createTextFixtures()

      act(() => {
        store.dispatch(setBuilderEditMode(BuilderEditMode.CONTENT))
      })
      act(() => {
        control.onChange('Typed')
        store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'Typed')))
        store.dispatch(changeDocument(documentKey, updateProp('color', 'red', 'blue')))
      })

      await screen.findByText('Refreshed server render')

      expect(renderRSCElement).toHaveBeenCalledTimes(1)

      // Nothing is owed once a refresh has shown the host's value.
      act(() => {
        store.dispatch(setBuilderEditMode(BuilderEditMode.BUILD))
      })
      await settle()

      expect(renderRSCElement).toHaveBeenCalledTimes(1)
    })

    test('is refreshed outside content mode for a value the host sent, which is then no longer pending', async () => {
      const { renderRSCElement, store, control } = await createTextFixtures()

      act(() => {
        control.onChange('Typed')
        store.dispatch(changeDocument(documentKey, updateProp('title', 'Before', 'Typed')))
      })

      await screen.findByText('Refreshed server render')

      expect(renderRSCElement).toHaveBeenCalledTimes(1)
      expect(control.wasSentByHost('Typed')).toBe(false)
    })
  })
})
