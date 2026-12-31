import { expect, it, vi } from 'vitest'
import { PartBoundary } from './PartBoundary'

it('says in the console what it caught, since the page may say nothing', () => {
  const said = vi.spyOn(console, 'error').mockImplementation(() => {})
  const error = new Error('No towns')
  new PartBoundary({ children: null }).componentDidCatch(error, { componentStack: 'in Towns' })
  expect(said).toHaveBeenCalledWith(expect.any(String), error, 'in Towns')
  said.mockRestore()
})
