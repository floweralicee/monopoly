import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

test('create from home, add optional stories, reload into the same lobby', async t => {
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
  await user.click(screen.getByText('Continue'))
  await screen.findByText('Optional stories')
  assert.equal(screen.queryByText('Lobby'), null)
  await user.type(screen.getAllByRole('textbox')[0], 'Discard this')
  await user.click(screen.getByText('Skip stories'))
  await user.click(await screen.findByText('Add stories (optional)'))
  assert.equal(screen.queryByDisplayValue('Discard this'), null)
  const fields = screen.getAllByRole('textbox')
  assert.equal(fields.length, 3)
  for (const [i, text] of ['Got the promotion', 'Funny', '<b>Monday</b>'].entries()) {
    await user.type(fields[i], text)
  }
  await user.click(screen.getByText('Save stories'))
  await screen.findByText('Edit stories (3)')
  assert.ok((screen.getByText('Start game') as HTMLButtonElement).disabled)
  app.unmount()
  render(<App/>)
  await user.click(await screen.findByText('Edit stories (3)'))
  assert.ok(screen.getByDisplayValue('<b>Monday</b>'))
})
