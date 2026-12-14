import { testDefinition, testResolveValue } from '../../testing/test-definition'

import { unstable_ContextValue } from '../context-value'

import { TextInput, TextInputDefinition } from './text-input'

describe('TextInput', () => {
  describe('constructor', () => {
    test.each(['bert', 'ernie', undefined])(
      'call with default value `%s` returns versioned definition',
      (value) => {
        expect(
          TextInput({
            label: 'TextInput',
            defaultValue: value,
          }),
        ).toMatchSnapshot()
      },
    )

    test('disallows extraneous properties', () => {
      TextInput({
        label: undefined,
        defaultValue: undefined,
        // @ts-expect-error
        extra: 'extra',
      })
    })
  })

  describe('assignability', () => {
    function assignTest(_def: TextInputDefinition) {}
    assignTest(TextInput())
    assignTest(TextInput({ label: 'TextInput' }))
    assignTest(TextInput({ defaultValue: 'text' }))
    assignTest(TextInput({ defaultValue: 'text' }))
    assignTest(TextInput({ defaultValue: 'text' as string }))
    assignTest(TextInput({ label: 'TextInput', defaultValue: undefined }))
    assignTest(TextInput({ label: undefined, defaultValue: undefined }))
    assignTest(
      TextInput({
        defaultValue: 'text',
        provides: unstable_ContextValue('text').ofType<string>(),
      }),
    )
  })
})

describe.each([
  [TextInput({ defaultValue: 'elmo', label: 'visible' }), ['bert', 'ernie']],
  [
    TextInput({ label: 'TextInput' }),
    ['big bird', 'cookie monster', undefined],
  ],
])('TextInput', (def, values) => {
  const invalidValues = [null, false, 5, []]
  testDefinition(def, values, invalidValues)
  testResolveValue(def, values)
})
