'use strict'

const jscad = require('../packages/modeling/src/index.js')

const { primitives, measurements, transforms } = jscad

const SHELL_SIZE = [20, 10, 4]
const SHELL_CENTER = [0, 0, 0]
const SPHERE_RADIUS = 2
const SPHERE_SEGMENTS = 16
const RECTANGLE_SIZE = [10, 20]
const RECTANGLE_CENTER = [0, 0]
const MOVE_DISTANCE_X = 10

const createOriginShell = () => primitives.cuboid({
  size: SHELL_SIZE,
  center: SHELL_CENTER
})

const createSphere = () => primitives.sphere({
  radius: SPHERE_RADIUS,
  segments: SPHERE_SEGMENTS
})

const createRectangle = () => primitives.rectangle({
  size: RECTANGLE_SIZE,
  center: RECTANGLE_CENTER
})

const createMovedShell = (offsetX = MOVE_DISTANCE_X) =>
  transforms.translate([offsetX, 0, 0], createOriginShell())

const boundsToAxes = (bounds) => ({
  x: [bounds[0][0], bounds[1][0]],
  y: [bounds[0][1], bounds[1][1]],
  z: [bounds[0][2], bounds[1][2]]
})

const measureModel = (model, options = {}) => {
  const row = {
    area: measurements.measureArea(model),
    volume: measurements.measureVolume(model),
    bounds: boundsToAxes(measurements.measureBoundingBox(model))
  }

  if (options.centroid) {
    row.centroid = measurements.measureCenterOfMass(model)
  }

  return row
}

const measureMovedShell = (offsetX = MOVE_DISTANCE_X) =>
  measureModel(createMovedShell(offsetX))

const measureQuote = (lastShellOffsetX = MOVE_DISTANCE_X) => {
  const originShell = createOriginShell()
  const sphere = createSphere()
  const rectangle = createRectangle()
  const movedShell = createMovedShell(lastShellOffsetX)

  return {
    shell: measureModel(originShell),
    sphere: measureModel(sphere, { centroid: true }),
    rectangle: measureModel(rectangle),
    combined: {
      area: measurements.measureAggregateArea([originShell, rectangle]),
      volume: measurements.measureAggregateVolume([originShell, rectangle]),
      bounds: boundsToAxes(
        measurements.measureAggregateBoundingBox([originShell, rectangle])
      )
    },
    movedShell: measureModel(movedShell)
  }
}

// JavaScript's default number-to-string conversion preserves the exact
// measurement digits produced by the geometry kernel.
const formatNumber = (value) => String(value)

module.exports = {
  MOVE_DISTANCE_X,
  createMovedShell,
  formatNumber,
  measureMovedShell,
  measureQuote
}
