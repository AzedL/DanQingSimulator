import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTianGongDamageBoost, TIAN_GONG_CARD_IDS } from '..'
import { Core, type CardOptions } from '../../core/Core'
import { CARD_IDS } from '../cardIds'

function createCore(
  cards: CardOptions[],
  duration: number,
  useRandom = false,
  sustainedDps = 0,
) {
  return new Core({
    cards,
    duration,
    sustainedDps,
    useRandom,
  })
}

function fireDamage(core: Core, key: string) {
  const value = core.damage.output().damageMap[key] ?? 0
  if (key === '本体伤害扣减') return value

  return Number(
    (
      value /
      (1 + getTianGongDamageBoost(core, TIAN_GONG_CARD_IDS.fire))
    ).toFixed(6),
  )
}

function count(core: Core, key: string) {
  return core.damage.output().countMap[key] ?? 0
}

function advanceQueue(core: Core, seconds: number) {
  const steps = Math.round(seconds * 2)
  for (let i = 0; i < steps; i++) {
    core.queue.process(0.5)
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('天火系 v3', () => {
  it('灼灼天炎 5 秒引导扣减本体伤害，0~5 秒造成 6 段伤害并累积 6000 灵蕴值', () => {
    const core = createCore(
      [{ id: CARD_IDS.zhuoZhuoTianYan, level: 0 }],
      6,
      false,
      100,
    )

    core.exec()

    expect(fireDamage(core, '本体伤害扣减')).toBe(-500)
    expect(count(core, '本体伤害扣减')).toBe(5)
    expect(count(core, '灼灼天炎')).toBe(6)
    expect(fireDamage(core, '灼灼天炎')).toBe(167252 * 5 + 325214)
    expect(core.lingYunValue).toBe(6000)
  })

  it('天火激化每 2 秒跳 1 次共 5 跳，剩最后 1 跳被覆盖时立即补结算', () => {
    const core = createCore(
      [{ id: CARD_IDS.zhuoZhuoTianYan, level: 0 }],
      0,
    )

    core.addLingYunValue(10000)
    advanceQueue(core, 8)
    expect(count(core, '天火激化')).toBe(4)

    // 剩最后 1 跳时被新激化覆盖，立即补结算第 5 跳并开启新 5 跳
    core.addLingYunValue(10000)
    expect(count(core, '天火激化')).toBe(5)

    advanceQueue(core, 10)
    expect(count(core, '天火激化')).toBe(10)
    expect(fireDamage(core, '天火激化')).toBe(93628 * 10)
  })

  it('烈焰突袭第 0 秒触发、1 秒后自爆，3 级 10 秒每 1 秒 1 跳共 10 跳不吃等级倍率，5 级累加 2000 灵蕴值与 5 层洞察', () => {
    const core = createCore([{ id: CARD_IDS.lieYanTuXi, level: 5 }], 12)

    core.exec()

    expect(count(core, '烈焰突袭')).toBe(1)
    expect(fireDamage(core, '烈焰突袭')).toBe(62640 * 2.5)
    expect(count(core, '烈焰突袭-3级')).toBe(10)
    expect(fireDamage(core, '烈焰突袭-3级')).toBe(13762 * 10)
    expect(core.lingYunValue).toBe(2000)
    expect(core.damage.insightLayers).toBe(5)
  })

  it('烈火燎原 3 级与洞察乘算、5 级释放瞬间挂 15 秒 +30% 增伤并在灼灼结束后持续 8 跳', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.lieHuoLiaoYuan, level: 5 },
      ],
      14,
    )
    core.damage.addInsight(5)

    core.exec()

    const expectedSkill = (167252 * 5 + 325214) * 1.2 * 1.15 * 1.3
    expect(fireDamage(core, '灼灼天炎')).toBeCloseTo(expectedSkill, 2)
    expect(count(core, '烈火燎原')).toBe(8)
    // 灼灼 0~5s，烈火燎原 6~13s 均在 0~15s 的 +30% 增伤窗口内
    expect(fireDamage(core, '烈火燎原')).toBeCloseTo(
      31752 * 2.5 * 8 * 1.3,
      2,
    )
  })

  it('爆焰燃空 5 级起手灼灼天炎时共触发 6+1=7 次，均吃等级倍率并累加 500 灵蕴值', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.baoYanRanKong, level: 5 },
      ],
      6,
    )

    core.exec()

    expect(count(core, '爆焰燃空')).toBe(6)
    expect(count(core, '爆焰燃空-5级')).toBe(1)
    expect(fireDamage(core, '爆焰燃空')).toBe(60273 * 2.5 * 6)
    expect(fireDamage(core, '爆焰燃空-5级')).toBe(60273 * 2.5)
    // 灼灼 6000 + 爆焰 7*500 = 9500
    expect(core.lingYunValue).toBe(9500)
  })

  it('赤焰天环 3 级每跳 2 次独立伤害，5 级将天火激化与赤焰天环改为 1.5 秒间隔 12 秒共 8 跳', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.chiYanTianHuan, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    advanceQueue(core, 12)

    expect(count(core, '天火激化')).toBe(8)
    expect(count(core, '赤焰天环')).toBe(16)
    expect(fireDamage(core, '赤焰天环')).toBe(15587 * 2.5 * 16)
  })

  it('神火迸发 1 秒/2 秒各造成 1 次伤害，3 级提高天火激化基础伤害 20%', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.shenHuoBengFa, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    advanceQueue(core, 1)
    expect(count(core, '神火迸发')).toBe(1)

    advanceQueue(core, 1)
    expect(count(core, '神火迸发')).toBe(2)
    expect(fireDamage(core, '神火迸发')).toBe(192864 * 2.5 * 2)

    advanceQueue(core, 8)
    expect(fireDamage(core, '天火激化')).toBeCloseTo(93628 * 1.2 * 5, 2)
  })

  it('随机模式下爆焰燃空 1 级按 30% 概率判定且不累加灵蕴值', () => {
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.2)
      .mockReturnValue(0.9)

    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.baoYanRanKong, level: 1 },
      ],
      6,
      true,
    )
    core.exec()

    expect(count(core, '爆焰燃空')).toBe(2)
    expect(fireDamage(core, '爆焰燃空')).toBe(60273 * 2)
    // 1 级爆焰燃空不加灵蕴值，仅灼灼天炎 6000
    expect(core.lingYunValue).toBe(6000)
  })
})
