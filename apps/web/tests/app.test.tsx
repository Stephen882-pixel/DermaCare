import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from '../src/app.tsx'

test('says that everyone in the demo is invented', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'DermaCare' })).toBeDefined()
  expect(screen.getByText(/invented/)).toBeDefined()
})
