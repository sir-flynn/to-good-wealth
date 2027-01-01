import type { WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { reportOnlyFailures } from './shaderReports'

it('reads out the reports of a shader that failed, and waits for none of one that did not', () => {
  const reports = vi.fn(() => 'a report')
  const card = { LINK_STATUS: 1, getProgramParameter: (program: string) => program === 'good', getProgramInfoLog: reports, getShaderInfoLog: reports }
  reportOnlyFailures({ getContext: () => card } as unknown as WebGLRenderer)
  const [ofProgram, ofShader] = [card.getProgramInfoLog, card.getShaderInfoLog] as unknown as ((of: string) => string)[]
  expect([ofProgram('good'), ofShader('its fragments')]).toEqual(['', ''])
  expect(reports).not.toHaveBeenCalled()
  expect([ofProgram('bad'), ofShader('its fragments')]).toEqual(['a report', 'a report'])
})
