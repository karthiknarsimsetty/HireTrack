import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import express from 'express'
import mongoose from 'mongoose'
import { createApp } from '../server/app.js'
import { localMongo } from '../server/local.js'
const app = createApp({ secret: randomUUID(), dev: true, secure: false })
app.use(express.static('dist'))
const browser = await chromium.launch({
  channel: process.env.USE_BUNDLED_CHROMIUM === 'true' ? undefined : 'chrome',
  headless: true,
})
let mongo, server
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
page.setDefaultTimeout(5000)
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.message)
})
page.on('response', (res) => {
  if (res.status() >= 400) console.error(res.url(), res.status())
})
const button = (name) => page.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
const field = (name) => page.locator('[name="' + name + '"]')
const nav = (name) => page.getByRole('link', { name, exact: true }).click()
const save = async () => {
  await click('Save changes')
  await page.waitForSelector('dialog', { state: 'detached' })
}
const email = randomUUID() + '@example.invalid',
  pass = randomUUID()
try {
  mongo = await localMongo()
  await mongoose.connect(mongo.getUri('browser'))
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.locator('.company').first().waitFor({ timeout: 15000 })
  await click('Dark mode')
  await page.selectOption('[aria-label="Activity period"]', '30')
  await click('Reminders')
  await page.getByText('Next 7 days').waitFor()
  await click('Reminders')
  await nav('Analytics')
  await page.locator('.breakdown button').last().click()
  assert.equal(await page.locator('tbody tr').count(), 9)
  await click('Light mode')
  await click('Account')
  await click('Create account')
  await field('name').fill('QA Example')
  await field('email').fill(email)
  await field('password').fill(pass)
  await click('Create account')
  await page.getByText('No applications yet').waitFor()
  console.log(
    'PASS demo, chart range, filter, theme, reminders and registration',
  )
  await click('Add application')
  await field('company').fill('Example & Co')
  await field('role').fill('Project Lead')
  await field('location').fill('Remote')
  await field('notes').fill('=2+2')
  await field('link').fill('https://example.org')
  await page.locator('dialog .primary').click()
  await page.locator('.company').waitFor()
  await click('Actions for Example & Co')
  await click('Schedule interview')
  await field('round').selectOption('Hiring manager')
  await field('interviewAt').fill('2030-02-17T16:30')
  await save()
  await nav('Interviews')
  await page.locator('.appointment').first().click()
  assert.equal(await field('interviewAt').inputValue(), '2030-02-17T16:30')
  await field('role').fill('QA Lead')
  await save()
  console.log('PASS create, schedule, edit, local time round trip')
  await click('Account')
  await click('Sign out')
  await field('email').fill(email)
  await field('password').fill(pass)
  await click('Sign in')
  await page.getByText('QA Lead').waitFor()
  await nav('Applications')
  await page.locator('.search input').fill('no matches')
  await page.getByText('No matching applications').waitFor()
  await page.locator('.search input').fill('qa lead')
  const download = page.waitForEvent('download')
  await click('Export CSV')
  const csv = await readFile(await (await download).path(), 'utf8')
  assert.ok(csv.includes("'=2+2") && csv.includes('QA Lead'))
  await click('Board')
  await page
    .locator('.board button')
    .dragTo(page.locator('.board section').nth(3))
  await save()
  await page
    .locator('.board section')
    .nth(3)
    .locator('button')
    .dragTo(page.locator('.board section').first())
  await page.locator('.board section').first().locator('button').waitFor()
  await click('List')
  await page.locator('.company').click()
  await click('Timeline')
  const timeline = page.getByRole('list', { name: 'Application timeline' })
  assert.equal(await timeline.getByRole('listitem').count(), 4)
  await timeline.getByText('Hiring manager').waitFor()
  await click('Done')
  console.log('PASS stored interview history after two board moves')
  await page.locator('.company').click()
  const endpoint = new URL('/api/applications', page.url()).href
  const [existing] = await (await page.request.get(endpoint)).json()
  const update = await page.request.put(endpoint + '/' + existing._id, {
    headers: { 'If-Match': '"' + existing.revision + '"' },
    data: {
      company: existing.company,
      role: existing.role,
      applied: existing.applied,
      status: existing.status,
      notes: 'Newer tab',
    },
  })
  assert.equal(update.status(), 200)
  await field('notes').fill('Older tab')
  await click('Save changes')
  await page.getByText(/changed in another tab/).waitFor()
  assert.equal(await field('notes').inputValue(), 'Older tab')
  await click('Reload latest')
  await page.waitForSelector('dialog', { state: 'detached' })
  await page.locator('.company').click()
  assert.equal(await field('notes').inputValue(), 'Newer tab')
  await click('Cancel')
  console.log('PASS stale tab warning and reload')
  console.log('PASS login, search, CSV, drag and drop')
  for (const width of [320, 375, 390, 768, 820, 980, 1280]) {
    await page.setViewportSize({ width, height: 780 })
    for (const tab of [
      'Dashboard',
      'Analytics',
      'Interviews',
      'Applications',
    ]) {
      await nav(tab)
      await page.getByRole('heading', { name: tab, exact: true }).waitFor()
      const delta = await page.evaluate(
        () => document.body.scrollWidth - window.innerWidth,
      )
      assert.ok(delta <= 1, tab + ' width ' + width + ' overflow ' + delta)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.company').click()
  await click('Delete application')
  await click('Delete')
  await page.getByText('No matching applications').waitFor()
  await page.reload()
  await page.getByText('No matching applications').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS 7 responsive sizes, mobile deletion, persistence, no JS errors',
  )
} finally {
  await browser.close()
  server?.close()
  await mongoose.disconnect()
  await mongo?.stop()
}
