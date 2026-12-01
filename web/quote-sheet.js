'use strict'

const {
  MOVE_DISTANCE_X,
  formatNumber,
  measureQuote,
  measureMovedShell
} = require('./quote-model')

const ROW_CONFIGS = [
  {
    key: 'shell',
    order: '第一行',
    title: '外壳',
    spec: '直边盒子；三边 20、10、4；中心在原点'
  },
  {
    key: 'sphere',
    order: '第二行',
    title: '球',
    spec: '半径 2；截面 16 段'
  },
  {
    key: 'rectangle',
    order: '第三行',
    title: '平面矩形',
    spec: '两边 10 和 20；位于高度 0 的平面'
  },
  {
    key: 'combined',
    order: '第四行',
    title: '外壳与矩形合并',
    spec: '同一张报价单上的合计行；面积、体积相加，两端取共同范围'
  },
  {
    key: 'moved-shell',
    dataKey: 'movedShell',
    order: '第五行',
    title: '挪开的外壳',
    spec: '与第一行同一个外壳；最后一行单独记录平移后的端点'
  }
]

const AXES = [
  { key: 'x', label: '横坐标' },
  { key: 'y', label: '纵坐标' },
  { key: 'z', label: '高度' }
]

const createElement = (tagName, className, textContent) => {
  const element = document.createElement(tagName)
  if (className) element.className = className
  if (textContent !== undefined) element.textContent = textContent
  return element
}

const createMetricCell = (field, value) => {
  const cell = createElement('td', `number metric-cell metric-${field}`)
  cell.dataset.field = field
  cell.dataset.value = formatNumber(value)

  const valueNode = createElement('span', 'value', formatNumber(value))
  cell.appendChild(valueNode)
  return cell
}

const createEndpointCell = (axis, endpoints) => {
  const cell = createElement('td', 'endpoint-cell')
  cell.dataset.axis = axis

  const minNode = createElement('span', 'number endpoint endpoint-min', formatNumber(endpoints[0]))
  minNode.dataset.end = `${axis}-min`
  minNode.dataset.value = formatNumber(endpoints[0])

  const separator = createElement('span', 'range-separator', '–')
  separator.setAttribute('aria-hidden', 'true')

  const maxNode = createElement('span', 'number endpoint endpoint-max', formatNumber(endpoints[1]))
  maxNode.dataset.end = `${axis}-max`
  maxNode.dataset.value = formatNumber(endpoints[1])

  cell.append(minNode, separator, maxNode)
  return cell
}

const createCentroidCell = (centroid) => {
  const cell = createElement('td', 'centroid-cell')

  if (!centroid) {
    cell.classList.add('is-empty')
    cell.textContent = '—'
    return cell
  }

  const list = createElement('div', 'centroid-list')
  const axes = ['x', 'y', 'z']

  axes.forEach((axis, index) => {
    const item = createElement('div', 'centroid-item')
    const axisLabel = createElement('span', 'centroid-axis', axis)
    axisLabel.setAttribute('aria-hidden', 'true')

    const value = centroid[index]
    const code = createElement('code', 'number centroid-value', formatNumber(value))
    code.dataset.centroid = axis
    code.dataset.value = formatNumber(value)
    code.setAttribute('aria-label', `质心 ${axis}：${formatNumber(value)}`)

    item.append(axisLabel, code)
    list.appendChild(item)
  })

  cell.appendChild(list)
  return cell
}

const createModelCell = (config) => {
  const cell = createElement('th', 'model-cell')
  cell.scope = 'row'

  const order = createElement('span', 'row-order', config.order)
  const title = createElement('span', 'row-title', config.title)
  const spec = createElement('span', 'row-spec', config.spec)

  cell.append(order, title, spec)
  return cell
}

const createQuoteRow = (config, measurement) => {
  const row = createElement('tr', `quote-row quote-row--${config.key}`)
  row.id = `row-${config.key}`
  row.dataset.row = config.key

  row.appendChild(createModelCell(config))
  row.appendChild(createMetricCell('area', measurement.area))
  row.appendChild(createMetricCell('volume', measurement.volume))

  AXES.forEach((axis) => {
    row.appendChild(createEndpointCell(axis.key, measurement.bounds[axis.key]))
  })

  row.appendChild(createCentroidCell(measurement.centroid))
  return row
}

const updateMovedRow = (offsetX, statusNode) => {
  const measurement = measureMovedShell(offsetX)
  const row = document.getElementById('row-moved-shell')

  AXES.forEach((axis) => {
    const [minValue, maxValue] = measurement.bounds[axis.key]
    const minNode = row.querySelector(`[data-end="${axis.key}-min"]`)
    const maxNode = row.querySelector(`[data-end="${axis.key}-max"]`)

    minNode.textContent = formatNumber(minValue)
    minNode.dataset.value = formatNumber(minValue)
    maxNode.textContent = formatNumber(maxValue)
    maxNode.dataset.value = formatNumber(maxValue)
  })

  row.dataset.offsetX = String(offsetX)

  if (statusNode) {
    statusNode.textContent = offsetX === 0
      ? '当前状态：最后一行已回到原点，横坐标两端为 -10 和 10。'
      : `当前状态：最后一行已沿横坐标挪开 ${formatNumber(offsetX)}，横坐标两端为 0 和 20。`
  }
}

const initQuoteSheet = () => {
  const tbody = document.getElementById('quote-rows')
  const statusNode = document.getElementById('move-status')
  const errorNode = document.getElementById('render-error')
  const moveAwayButton = document.getElementById('move-away-button')
  const moveOriginButton = document.getElementById('move-origin-button')

  if (!tbody || !statusNode || !moveAwayButton || !moveOriginButton) {
    throw new Error('报价单页面结构不完整')
  }

  const initialOffsetX = MOVE_DISTANCE_X
  const measurements = measureQuote(initialOffsetX)

  ROW_CONFIGS.forEach((config) => {
    const measurement = measurements[config.dataKey || config.key]
    tbody.appendChild(createQuoteRow(config, measurement))
  })

  const state = { offsetX: initialOffsetX }

  moveAwayButton.addEventListener('click', () => {
    state.offsetX = MOVE_DISTANCE_X
    updateMovedRow(state.offsetX, statusNode)
  })

  moveOriginButton.addEventListener('click', () => {
    state.offsetX = 0
    updateMovedRow(state.offsetX, statusNode)
  })

  updateMovedRow(initialOffsetX, statusNode)

  if (errorNode) errorNode.hidden = true

  window.QuoteSheet = {
    measureQuote,
    measureMovedShell,
    formatNumber,
    get state () {
      return { offsetX: state.offsetX }
    }
  }
}

if (typeof document !== 'undefined') {
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initQuoteSheet, { once: true })
    } else {
      initQuoteSheet()
    }
  } catch (error) {
    const errorNode = document.getElementById('render-error')
    if (errorNode) {
      errorNode.hidden = false
      errorNode.textContent = `报价测量失败：${error.message}`
    }
    throw error
  }
}

module.exports = {
  ROW_CONFIGS,
  updateMovedRow
}
