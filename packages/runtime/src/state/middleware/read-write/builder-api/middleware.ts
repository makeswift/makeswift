import { type Middleware } from '@reduxjs/toolkit'

import { type Action } from '../../../actions'

import { BuilderActionTypes } from '../../../builder-api/action-types'

import { actionMiddleware } from '../../../toolkit'

import { type BuilderAPIProxy } from '../../../builder-api/proxy'
import { HostActionTypes } from '../../../host-api'

import { type State, type Dispatch } from '../../../read-write-state'
import { initializeBuilderConnection } from './initialize-connection'
import { MountChangeActionBuffer } from './mount-change-action-buffer'

export function builderAPIMiddleware(
  builderProxy: BuilderAPIProxy,
): Middleware<Dispatch, State, Dispatch> {
  const mountChangeBuffer = new MountChangeActionBuffer(action => builderProxy.execute(action))

  return actionMiddleware(({ dispatch }) => next => {
    if (typeof window === 'undefined') return (action: Action) => next(action)

    let cleanUp = () => {}
    return (action: Action) => {
      switch (action.type) {
        case BuilderActionTypes.MOUNT_COMPONENT:
        case BuilderActionTypes.UNMOUNT_COMPONENT:
          mountChangeBuffer.schedule(action)
          break

        case BuilderActionTypes.CHANGE_ELEMENT_BOX_MODELS:
        case BuilderActionTypes.CHANGE_ELEMENT_EDITABLE_BOXES:
        case BuilderActionTypes.CHANGE_DOCUMENT_ELEMENT_SIZE:
        case BuilderActionTypes.MESSAGE_BUILDER_PROP_CONTROLLER:
        case BuilderActionTypes.HANDLE_WHEEL:
        case BuilderActionTypes.HANDLE_POINTER_MOVE:
        case BuilderActionTypes.ELEMENT_FROM_POINT_CHANGE:
        case BuilderActionTypes.SET_LOCALE:
        case BuilderActionTypes.SET_BREAKPOINTS:
        case BuilderActionTypes.REGISTER_BUILDER_DOCUMENT:
        case BuilderActionTypes.UNREGISTER_BUILDER_DOCUMENT:
        case BuilderActionTypes.REGISTER_BUILDER_COMPONENT:
        case BuilderActionTypes.UNREGISTER_BUILDER_COMPONENT:
          builderProxy.execute(action)
          break

        case HostActionTypes.CHANGE_DOCUMENT_ELEMENT_SCROLL_TOP:
          window.document.documentElement.scrollTo({
            top: action.payload.scrollTop,
            behavior: 'instant',
          })
          break

        case HostActionTypes.SCROLL_DOCUMENT_ELEMENT:
          window.document.documentElement.scrollBy({
            top: action.payload.scrollTopDelta,
            behavior: 'instant',
          })
          break

        case HostActionTypes.SET_BUILDER_EDIT_MODE:
          window.getSelection()?.removeAllRanges()
          break

        case HostActionTypes.INIT:
          // dispatched by the parent window after establishing the connection
          // and in response to host's client-side navigation
          cleanUp() // cleanup existing connection setup, if any
          cleanUp = dispatch(initializeBuilderConnection(builderProxy))
          break

        case HostActionTypes.CLEAN_UP:
          // dispatched by the parent window on disconnect
          cleanUp()
          cleanUp = () => {}
          break
      }

      return next(action)
    }
  })
}
