'use strict'

const assert = require('node:assert/strict')
const {
  formatNumber,
  measureMovedShell,
  measureQuote
} = require('../web/quote-model')

const exact = (value, expected) => {
  assert.equal(formatNumber(value), expected, `expected ${expected}, got ${formatNumber(value)}`)
}

const assertEndpoints = (bounds, expected) => {
  assert.deepEqual(
    {
      x: [formatNumber(bounds.x[0]), formatNumber(bounds.x[1])],
      y: [formatNumber(bounds.y[0]), formatNumber(bounds.y[1])],
      z: [formatNumber(bounds.z[0]), formatNumber(bounds.z[1])]
    },
    expected
  )
}

const quote = measureQuote(10)

exact(quote.shell.area, '640')
exact(quote.shell.volume, '800.0000000000001')
assertEndpoints(quote.shell.bounds, {
  x: ['-10', '10'],
  y: ['-5', '5'],
  z: ['-2', '2']
})

exact(quote.sphere.area, '48.66675775421734')
exact(quote.sphere.volume, '31.41277111289021')
assertEndpoints(quote.sphere.bounds, {
  x: ['-2', '2'],
  y: ['-2', '2'],
  z: ['-2', '2']
})
assert.deepEqual(quote.sphere.centroid.map(formatNumber), [
  '1.3253642371703776e-17',
  '1.415378558278199e-16',
  '-8.83576158113585e-19'
])

exact(quote.rectangle.area, '200')
exact(quote.rectangle.volume, '0')
assertEndpoints(quote.rectangle.bounds, {
  x: ['-5', '5'],
  y: ['-10', '10'],
  z: ['0', '0']
})

exact(quote.combined.area, '840')
exact(quote.combined.volume, '800.0000000000001')
assertEndpoints(quote.combined.bounds, {
  x: ['-10', '10'],
  y: ['-10', '10'],
  z: ['-2', '2']
})

exact(quote.movedShell.area, '640')
exact(quote.movedShell.volume, '800.0000000000001')
assertEndpoints(quote.movedShell.bounds, {
  x: ['0', '20'],
  y: ['-5', '5'],
  z: ['-2', '2']
})

const atOrigin = measureMovedShell(0)
exact(atOrigin.area, '640')
exact(atOrigin.volume, '800.0000000000001')
assertEndpoints(atOrigin.bounds, {
  x: ['-10', '10'],
  y: ['-5', '5'],
  z: ['-2', '2']
})

const movedAgain = measureMovedShell(10)
assert.deepEqual(movedAgain.bounds, quote.movedShell.bounds)

const quoteAtOrigin = measureQuote(0)
assert.equal(formatNumber(quoteAtOrigin.shell.area), '640')
assert.equal(formatNumber(quoteAtOrigin.shell.volume), '800.0000000000001')
assert.deepEqual(quoteAtOrigin.combined.bounds, quote.combined.bounds)
assert.deepEqual(quoteAtOrigin.sphere.centroid, quote.sphere.centroid)
assert.deepEqual(quoteAtOrigin.rectangle.bounds, quote.rectangle.bounds)

console.log('All quote measurements and move transitions match the requested figures.')
