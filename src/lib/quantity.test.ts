import { describe, expect, it } from 'vitest'
import { addQuantities, formatQuantity, formatUnitCost, isZero, plainQuantity } from './quantity'

describe('quantities', () => {
  it.each([
    ['1500.000', 'GRAM', '1,500 g'],
    ['0.000', 'GRAM', '0 g'],
    ['100.000', 'PIECE', '100 pcs'],
    ['1234567.250', 'MILLILITRE', '1,234,567.25 ml'],
    ['-1500.500', 'GRAM', '-1,500.5 g'],
  ] as const)('formats %s %s as %s', (quantity, unit, expected) => {
    expect(formatQuantity(quantity, unit)).toBe(expected)
  })

  it('removes only zeros after the decimal point', () => {
    expect(plainQuantity('100')).toBe('100')
    expect(plainQuantity('100.000')).toBe('100')
    expect(plainQuantity('0.050')).toBe('0.05')
  })

  it.each([
    ['0.100', '0.2', '0.300'],
    ['200.000', '-300', '-100.000'],
    ['99999999999.998', '0.001', '99999999999.999'],
    ['0.500', '-1', '-0.500'],
  ])('adds %s and %s exactly', (a, b, expected) => {
    expect(addQuantities(a, b)).toBe(expected)
  })

  it('recognises zero', () => {
    expect(['0', '0.000', '-0.00'].every(isZero)).toBe(true)
    expect(['10', '0.001'].some(isZero)).toBe(false)
  })
})

describe('formatUnitCost', () => {
  it.each([
    ['0.320000', 'GRAM', 'Rs. 320.00', 'per kg'],
    ['0.000005', 'GRAM', 'Rs. 0.01', 'per kg'],
    ['1.250000', 'MILLILITRE', 'Rs. 1,250.00', 'per litre'],
    ['45.505000', 'PIECE', 'Rs. 45.51', 'per piece'],
  ] as const)('shows %s for each %s as %s %s', (unitCost, unit, cost, per) => {
    expect(formatUnitCost(unitCost, unit)).toEqual({ cost, per })
  })
})
