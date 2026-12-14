import { testDefinition, testResolveValue } from '../../testing/test-definition'

import { unstable_ContextValue } from '../context-value'

import { TextArea, TextAreaDefinition } from './text-area'

describe('TextArea', () => {
  describe('constructor', () => {
    test.each(['Toy Story', 'Cars', undefined])(
      'call with default value `%s` returns versioned definition',
      (value) => {
        expect(
          TextArea({
            label: 'TextArea',
            defaultValue: value,
          }),
        ).toMatchSnapshot()
      },
    )

    test('disallows extraneous properties', () => {
      TextArea({
        label: undefined,
        defaultValue: undefined,
        // @ts-expect-error
        extra: 'extra',
      })
    })
  })

  describe('assignability', () => {
    function assignTest(_def: TextAreaDefinition) {}
    assignTest(TextArea())
    assignTest(TextArea({ label: 'TextArea' }))
    assignTest(TextArea({ defaultValue: 'text' }))
    assignTest(TextArea({ defaultValue: 'text', rows: 3 }))
    assignTest(TextArea({ defaultValue: 'text' as string }))
    assignTest(TextArea({ defaultValue: undefined, rows: undefined }))
    assignTest(
      TextArea({ label: undefined, defaultValue: undefined, rows: undefined }),
    )
    assignTest(
      TextArea({
        defaultValue: 'text',
        provides: unstable_ContextValue('text').ofType<string>(),
      }),
    )
  })
})

describe.each([
  [
    TextArea({ defaultValue: 'Up', label: 'visible' }),
    ['Toy Story 3', "Monster's Inc."],
  ],
  [TextArea({ label: 'TextArea' }), ['WALL-E', 'Ratatouille', undefined]],
])('TextArea', (def, values) => {
  const invalidValues = [null, false, 5, []]
  testDefinition(def, values, invalidValues)
  testResolveValue(def, values)
})
