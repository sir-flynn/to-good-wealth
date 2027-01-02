import { expect, it } from 'vitest'
import { addToShader, patchShader } from './patchShader'

const SHADER = 'void main() {\n#include <map_fragment>\n}'

it('puts something else in place of a part, dollar signs and all', () => {
  expect(patchShader(SHADER, '#include <map_fragment>', 'float a = 1.; // $& $1')).toBe('void main() {\nfloat a = 1.; // $& $1\n}')
})

it('keeps the part when it only adds to it', () => {
  expect(addToShader(SHADER, '#include <map_fragment>', 'float b;')).toContain('#include <map_fragment>\nfloat b;')
})

it('says so when three.js no longer has the part', () => {
  expect(() => patchShader(SHADER, '#include <common>', '')).toThrow('has no "#include <common>"')
})
