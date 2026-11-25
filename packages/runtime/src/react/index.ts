export { useIsInBuilder } from '../runtimes/react/hooks/use-is-in-builder'

// What host code needs to edit parts of an element in place with its own editor.
export { useBuilderEditMode as unstable_useBuilderEditMode } from '../runtimes/react/hooks/use-builder-edit-mode'
export { BuilderEditMode as unstable_BuilderEditMode } from '../state/modules/builder-edit-mode'
export { unstable_useGetBuilderPointer } from '../runtimes/react/hooks/unstable-use-builder-pointer'
export { unstable_useReportEditableBoxes } from '../runtimes/react/hooks/unstable-use-report-editable-boxes'
// The control instances of the element the calling component is rendered in, by prop
// name, or `null` outside the builder. Host code uses them to message a prop's
// control, as the built-in rich text does.
export { useControlInstances as unstable_useControlInstances } from '../runtimes/react/hooks/use-control-instances'
