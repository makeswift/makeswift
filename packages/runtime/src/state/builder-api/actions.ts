import { type ThunkAction } from '@reduxjs/toolkit'

import { type SerializedControl } from '../../builder'
import { type PropControllerMessage } from '../../prop-controllers/instances'

import { type Document } from '../modules/read-only-documents'
import { type ComponentMeta } from '../modules/components-meta'
import { type BoxDisplayModel } from '../modules/read-write/box-models'

import { type ElementSize } from '../middleware/read-write/builder-api/element-size'
import { type DocumentPayload, type SharedAction } from '../shared-api'

import { type HostNavigationEvent } from './api'
import {
  type SetBreakpointsAction,
  type SetLocaleAction,
} from '../actions/internal/read-only-actions'

export * from '../shared-api'
export { setBreakpoints } from '../actions/internal/read-only-actions'
export { setLocale } from '../actions/internal/read-only-actions'

import { BuilderActionTypes } from './action-types'

type ActionWithTransferables<A> = A & {
  transferables?: Transferable[]
}

type MakeswiftConnectionCheckAction = {
  type: typeof BuilderActionTypes.MAKESWIFT_CONNECTION_CHECK
}

export type MountComponentAction = {
  type: typeof BuilderActionTypes.MOUNT_COMPONENT
  payload: { documentKey: string; elementKey: string }
}

export type UnmountComponentAction = {
  type: typeof BuilderActionTypes.UNMOUNT_COMPONENT
  payload: { documentKey: string; elementKey: string }
}

type ChangeDocumentElementSizeAction = {
  type: typeof BuilderActionTypes.CHANGE_DOCUMENT_ELEMENT_SIZE
  payload: { size: ElementSize }
}

type ChangeElementBoxModelsAction = {
  type: typeof BuilderActionTypes.CHANGE_ELEMENT_BOX_MODELS
  payload: { changedElementBoxModels: Map<string, Map<string, BoxDisplayModel | null>> }
}

type ChangeElementEditableBoxesAction = {
  type: typeof BuilderActionTypes.CHANGE_ELEMENT_EDITABLE_BOXES
  payload: { documentKey: string; elementKey: string; boxModels: BoxDisplayModel[] }
}

type MessageBuilderPropControllerAction<T = PropControllerMessage> = {
  type: typeof BuilderActionTypes.MESSAGE_BUILDER_PROP_CONTROLLER
  payload: { documentKey: string; elementKey: string; propName: string; message: T }
}

type HandleWheelAction = {
  type: typeof BuilderActionTypes.HANDLE_WHEEL
  payload: { deltaX: number; deltaY: number }
}

type HandlePointerMoveAction = {
  type: typeof BuilderActionTypes.HANDLE_POINTER_MOVE
  payload: { clientX: number; clientY: number }
}

type ElementFromPointChangeAction = {
  type: typeof BuilderActionTypes.ELEMENT_FROM_POINT_CHANGE
  payload: { keys: { documentKey: string; elementKey: string } | null }
}

type RegisterBuilderDocumentAction = {
  type: typeof BuilderActionTypes.REGISTER_BUILDER_DOCUMENT
  payload: { documentKey: string; document: DocumentPayload }
}

type UnregisterBuilderDocumentAction = {
  type: typeof BuilderActionTypes.UNREGISTER_BUILDER_DOCUMENT
  payload: { documentKey: string }
}

type RegisterBuilderComponentAction = {
  type: typeof BuilderActionTypes.REGISTER_BUILDER_COMPONENT
  payload: {
    type: string
    meta: ComponentMeta
    serializedControls: Record<string, SerializedControl>
  }
}

type UnregisterBuilderComponentAction = {
  type: typeof BuilderActionTypes.UNREGISTER_BUILDER_COMPONENT
  payload: { type: string }
}

type HandleHostNavigateAction = {
  type: typeof BuilderActionTypes.HANDLE_HOST_NAVIGATE
  payload: HostNavigationEvent
}

export type BuilderAction =
  | SharedAction
  | SetBreakpointsAction
  | SetLocaleAction
  | MakeswiftConnectionCheckAction
  | MountComponentAction
  | UnmountComponentAction
  | ChangeDocumentElementSizeAction
  | ChangeElementBoxModelsAction
  | ChangeElementEditableBoxesAction
  | MessageBuilderPropControllerAction
  | HandleWheelAction
  | HandlePointerMoveAction
  | ElementFromPointChangeAction
  | RegisterBuilderDocumentAction
  | UnregisterBuilderDocumentAction
  | RegisterBuilderComponentAction
  | UnregisterBuilderComponentAction
  | HandleHostNavigateAction

export function makeswiftConnectionCheck(): MakeswiftConnectionCheckAction {
  return { type: BuilderActionTypes.MAKESWIFT_CONNECTION_CHECK }
}

export function mountComponent(documentKey: string, elementKey: string): MountComponentAction {
  return { type: BuilderActionTypes.MOUNT_COMPONENT, payload: { documentKey, elementKey } }
}

export function unmountComponent(documentKey: string, elementKey: string): UnmountComponentAction {
  return { type: BuilderActionTypes.UNMOUNT_COMPONENT, payload: { documentKey, elementKey } }
}

export function mountComponentEffect(
  documentKey: string,
  elementKey: string,
): ThunkAction<() => void, unknown, unknown, BuilderAction> {
  return dispatch => {
    dispatch(mountComponent(documentKey, elementKey))

    return () => {
      dispatch(unmountComponent(documentKey, elementKey))
    }
  }
}

export function changeDocumentElementSize(size: ElementSize): ChangeDocumentElementSizeAction {
  return { type: BuilderActionTypes.CHANGE_DOCUMENT_ELEMENT_SIZE, payload: { size } }
}

export function changeElementBoxModels(
  changedElementBoxModels: Map<string, Map<string, BoxDisplayModel | null>>,
): ChangeElementBoxModelsAction {
  return {
    type: BuilderActionTypes.CHANGE_ELEMENT_BOX_MODELS,
    payload: { changedElementBoxModels },
  }
}

/**
 * The boxes of the parts of an element that the host edits in place itself, like
 * the texts of a widget. The builder lets pointer events through to them in content
 * mode. An empty list means the element has none.
 */
export function changeElementEditableBoxes(
  documentKey: string,
  elementKey: string,
  boxModels: BoxDisplayModel[],
): ChangeElementEditableBoxesAction {
  return {
    type: BuilderActionTypes.CHANGE_ELEMENT_EDITABLE_BOXES,
    payload: { documentKey, elementKey, boxModels },
  }
}

export function messageBuilderPropController<T>(
  documentKey: string,
  elementKey: string,
  propName: string,
  message: T,
): MessageBuilderPropControllerAction<T> {
  return {
    type: BuilderActionTypes.MESSAGE_BUILDER_PROP_CONTROLLER,
    payload: { documentKey, elementKey, propName, message },
  }
}

export function handleWheel(payload: { deltaX: number; deltaY: number }): HandleWheelAction {
  return { type: BuilderActionTypes.HANDLE_WHEEL, payload }
}

export function handlePointerMove(payload: {
  clientX: number
  clientY: number
}): HandlePointerMoveAction {
  return { type: BuilderActionTypes.HANDLE_POINTER_MOVE, payload }
}

export function elementFromPointChange(
  keys: {
    documentKey: string
    elementKey: string
  } | null,
): ElementFromPointChangeAction {
  return { type: BuilderActionTypes.ELEMENT_FROM_POINT_CHANGE, payload: { keys } }
}

export function registerBuilderDocument(document: Document): RegisterBuilderDocumentAction {
  return {
    type: BuilderActionTypes.REGISTER_BUILDER_DOCUMENT,
    payload: { documentKey: document.key, document },
  }
}

export function unregisterBuilderDocument(documentKey: string): UnregisterBuilderDocumentAction {
  return { type: BuilderActionTypes.UNREGISTER_BUILDER_DOCUMENT, payload: { documentKey } }
}

export function registerBuilderDocumentsEffect(
  documents: Document[],
): ThunkAction<() => void, unknown, unknown, BuilderAction> {
  return dispatch => {
    documents.forEach(document => dispatch(registerBuilderDocument(document)))

    return () => {
      documents.forEach(document => dispatch(unregisterBuilderDocument(document.key)))
    }
  }
}

export function registerBuilderComponent(
  payload: RegisterBuilderComponentAction['payload'],
  transferables?: Transferable[],
): ActionWithTransferables<RegisterBuilderComponentAction> {
  return {
    type: BuilderActionTypes.REGISTER_BUILDER_COMPONENT,
    payload,
    transferables,
  }
}

export function unregisterBuilderComponent(
  payload: UnregisterBuilderComponentAction['payload'],
): UnregisterBuilderComponentAction {
  return { type: BuilderActionTypes.UNREGISTER_BUILDER_COMPONENT, payload }
}

export function hasTransferables<A extends BuilderAction>(
  action: A,
): action is ActionWithTransferables<A> {
  return 'transferables' in action && Array.isArray(action.transferables)
}
