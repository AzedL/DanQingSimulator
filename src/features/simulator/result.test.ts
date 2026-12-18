import { describe, expect, it } from 'vitest'
import type { CoreOptions, DamageOutput } from '../../kernel'
import {
  buildDamageDetails,
  calculateDps,
  formatDamage,
  mergeDamageDetails,
} from './result'

const options: CoreOptions = {
  cards: [],
  duration: 10,
  sustainedDps: 100,
  useRandom: false,
}

const output: DamageOutput = {
  damageMap: {
    爆焰燃空: 600,
    '爆焰燃空-5级': 400,
    本体伤害扣减: -200,
  },
  countMap: {},
  damageMapList: [],
  countMapList: [],
  tickCount: 10,
  totalDamage: 800,
}

describe('模拟结果转换', () => {
  it('总秒伤只包含内核伤害', () => {
    expect(calculateDps(output, options)).toBe(80)
  })

  it('格式化伤害为保留两位小数的W', () => {
    expect(formatDamage(23823776.44)).toBe('2382.38W')
    expect(formatDamage(600)).toBe('0.06W')
    expect(formatDamage(0)).toBe('0W')
  })

  it('生成总计和各伤害明细', () => {
    expect(buildDamageDetails(output, options)).toEqual([
      { key: 'total', damage: 800, dps: 80, proportion: 100 },
      { key: '爆焰燃空', damage: 600, dps: 60, proportion: 75 },
      { key: '爆焰燃空-5级', damage: 400, dps: 40, proportion: 50 },
      { key: '本体伤害扣减', damage: -200, dps: -20, proportion: -25 },
    ])
  })

  it('按伤害名称第一段合并同名伤害', () => {
    const detail = buildDamageDetails(output, options)
    expect(mergeDamageDetails(detail)).toContainEqual({
      key: '爆焰燃空',
      damage: 1000,
      dps: 100,
      proportion: 125,
    })
  })

  it('总秒伤为0时明细占比为0', () => {
    const emptyOptions = { ...options, sustainedDps: 0 }
    const emptyOutput = {
      ...output,
      damageMap: { 测试: 0 },
      totalDamage: 0,
    }

    expect(buildDamageDetails(emptyOutput, emptyOptions)).toEqual([
      { key: 'total', damage: 0, dps: 0, proportion: 100 },
      { key: '测试', damage: 0, dps: 0, proportion: 0 },
    ])
  })
})
