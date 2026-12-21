import { describe, expect, it } from 'vitest'
import { parseFormDefinition } from './form-schema'

const SEC_ID = '11111111-1111-4111-8111-111111111111'
const FIELD_ID = '22222222-2222-4222-8222-222222222222'
const FIELD_ID_2 = '33333333-3333-4333-8333-333333333333'

describe('parseFormDefinition', () => {
  it('menormalisasi prefix legacy bucket= pada optionSourceKey ke properti bucket', () => {
    const def = parseFormDefinition({
      version: 17,
      sections: [
        {
          id: SEC_ID,
          name: 'dewasa',
          label: 'Dewasa',
          description: null,
          order: 0,
          active: true,
          visibilityRules: [],
          fields: [
            {
              id: FIELD_ID,
              name: 'dewasa::umur',
              label: 'Umur',
              type: 'number',
              required: false,
              active: true,
              order: 0,
              description: null,
              placeholder: null,
              columns: null,
              optionSourceType: null,
              optionSourceKey: 'bucket=identitas',
              options: [],
              autofill: [],
              visibilityRules: [],
            },
            {
              id: FIELD_ID_2,
              name: 'dewasa::keluhan',
              label: 'Keluhan',
              type: 'text',
              required: false,
              active: true,
              order: 1,
              description: null,
              placeholder: null,
              columns: null,
              bucket: 'kolom',
              optionSourceType: null,
              optionSourceKey: null,
              options: [],
              autofill: [],
              visibilityRules: [],
            },
          ],
        },
      ],
    })

    const [lama, baru] = def.sections[0]!.fields
    expect(lama?.bucket).toBe('identitas')
    expect(lama?.optionSourceKey).toBeNull()
    expect(baru?.bucket).toBe('kolom')
    expect(baru?.optionSourceKey).toBeNull()
  })
})
