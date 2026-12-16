import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

test('create from home, write three cards, reload into the same lobby', async t => {
  const url = `http://${process.env.TEST_HOST || 'localhost:5173'}/`
  const { window } = new JSDOM('<!doctype html><html><body></body></html>', { url })
  const { document, location, history, localStorage } = window
  Object.assign(globalThis, { window, document, location, history, localStorage })
  window.scrollTo = () => {}
  const { render, screen, cleanup } = await import('@testing-library/react')
  const { default: userEvent } = await import('@testing-library/user-event')
  const { App } = await import('../src/main')
  const user = userEvent.setup()
  t.after(() => { cleanup(); window.close() })
  const app = render(<App/>)
  await user.click(screen.getByRole('button', { name: 'Create game' }))
  const name = await screen.findByLabelText('Your name', {}, { timeout: 5000 })
  assert.match(location.search, /^\?room=[A-Z]{4}$/)
  await user.type(name, 'Local tester')
  await user.click(screen.getByText('Enter lobby'))
  await user.type(await screen.findByLabelText('Magical moment 1'), 'Got the promotion')
  await user.type(screen.getByLabelText('Embarrassing moment 1'), 'Cried in a Waymo')
  await user.type(screen.getByLabelText('Normal moment 1'), '<b>Monday</b>')
  await user.click(screen.getByText('Save my cards'))
  await screen.findByText('Edit my 3 cards')
  assert.ok((screen.getByText('Start game') as HTMLButtonElement).disabled)
  app.unmount()
  render(<App/>)
  await user.click(await screen.findByText('Edit my 3 cards'))
  assert.ok(screen.getByDisplayValue('<b>Monday</b>'))
})
