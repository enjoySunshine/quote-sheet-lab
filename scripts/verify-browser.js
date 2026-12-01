'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const url = process.env.QUOTE_URL || 'http://127.0.0.1:8123/index.html'
const screenshotDir = process.env.QUOTE_SCREENSHOT_DIR || '/tmp/quote-sheet'
fs.mkdirSync(screenshotDir, { recursive: true })

const readRow = (page, id) => page.evaluate((rowId) => {
  const text = (selector) => {
    const node = document.querySelector(`#${rowId} ${selector}`)
    return node ? node.textContent.trim() : null
  }
  const endpoints = (axis) => ({
    min: text(`[data-end="${axis}-min"]`),
    max: text(`[data-end="${axis}-max"]`)
  })

  return {
    area: text('[data-field="area"] .value'),
    volume: text('[data-field="volume"] .value'),
    x: endpoints('x'),
    y: endpoints('y'),
    z: endpoints('z'),
    centroid: ['x', 'y', 'z'].map((axis) => text(`[data-centroid="${axis}"]`)),
    offset: document.getElementById(rowId).dataset.offsetX
  }
}, id)

const run = async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const problems = []

  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console.error: ${message.text()}`)
  })
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.stack || error.message}`))

  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForSelector('#row-moved-shell [data-end="x-max"]', { state: 'visible' })
  await page.waitForFunction(() => window.QuoteSheet !== undefined)

  const shell = await readRow(page, 'row-shell')
  assert.equal(shell.area, '640')
  assert.equal(shell.volume, '800.0000000000001')
  assert.deepEqual([shell.x.min, shell.x.max, shell.y.min, shell.y.max, shell.z.min, shell.z.max], [
    '-10', '10', '-5', '5', '-2', '2'
  ])

  const sphere = await readRow(page, 'row-sphere')
  assert.equal(sphere.area, '48.66675775421734')
  assert.equal(sphere.volume, '31.41277111289021')
  assert.deepEqual([sphere.x.min, sphere.x.max, sphere.y.min, sphere.y.max, sphere.z.min, sphere.z.max], [
    '-2', '2', '-2', '2', '-2', '2'
  ])
  assert.deepEqual(sphere.centroid, [
    '1.3253642371703776e-17',
    '1.415378558278199e-16',
    '-8.83576158113585e-19'
  ])

  const rectangle = await readRow(page, 'row-rectangle')
  assert.equal(rectangle.area, '200')
  assert.equal(rectangle.volume, '0')
  assert.deepEqual([rectangle.x.min, rectangle.x.max, rectangle.y.min, rectangle.y.max, rectangle.z.min, rectangle.z.max], [
    '-5', '5', '-10', '10', '0', '0'
  ])

  const combined = await readRow(page, 'row-combined')
  assert.equal(combined.area, '840')
  assert.equal(combined.volume, '800.0000000000001')
  assert.deepEqual([combined.x.min, combined.x.max, combined.y.min, combined.y.max, combined.z.min, combined.z.max], [
    '-10', '10', '-10', '10', '-2', '2'
  ])

  let moved = await readRow(page, 'row-moved-shell')
  assert.equal(moved.offset, '10')
  assert.deepEqual([moved.x.min, moved.x.max], ['0', '20'])
  await page.screenshot({ path: path.join(screenshotDir, 'initial-moved.png'), fullPage: true })

  await page.getByRole('button', { name: '点回原点', exact: true }).click()
  moved = await readRow(page, 'row-moved-shell')
  assert.equal(moved.offset, '0')
  assert.deepEqual([moved.x.min, moved.x.max], ['-10', '10'])
  await page.screenshot({ path: path.join(screenshotDir, 'at-origin.png'), fullPage: true })

  await page.getByRole('button', { name: '挪开', exact: true }).click()
  moved = await readRow(page, 'row-moved-shell')
  assert.equal(moved.offset, '10')
  assert.deepEqual([moved.x.min, moved.x.max], ['0', '20'])
  await page.screenshot({ path: path.join(screenshotDir, 'moved-again.png'), fullPage: true })

  const unchanged = await page.evaluate(() => ({
    shell: document.getElementById('row-shell').outerHTML,
    sphere: document.getElementById('row-sphere').outerHTML,
    rectangle: document.getElementById('row-rectangle').outerHTML,
    combined: document.getElementById('row-combined').outerHTML
  }))
  assert.ok(unchanged.shell.includes('>640<'))
  assert.ok(unchanged.sphere.includes('48.66675775421734'))
  assert.ok(unchanged.rectangle.includes('>0<'))
  assert.ok(unchanged.combined.includes('>840<'))

  if (problems.length > 0) throw new Error(problems.join('\n'))

  await browser.close()
  console.log(`Real Chromium verification passed. Screenshots: ${screenshotDir}`)
}

run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
