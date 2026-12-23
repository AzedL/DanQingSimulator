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

function woodDamage(core: Core, key: string) {
  const value = core.damage.output().damageMap[key] ?? 0
  if (key === '本体伤害扣减') return value

  return Number(
    (
      value /
      (1 + getTianGongDamageBoost(core, TIAN_GONG_CARD_IDS.wood))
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

describe('苍木系 v3', () => {
  it('青芜浮生开局预读立刻触发冲击波并召唤 2 只木引青灵（10s 共 10 次攻击），木引青灵不吃洞察，后续施法扣 2 秒本体伤害', () => {
    const core = createCore(
      [{ id: CARD_IDS.qingWuFuSheng, level: 0 }],
      12,
      false,
      100,
    )
    core.damage.addInsight(10)

    core.exec()

    expect(woodDamage(core, '本体伤害扣减')).toBe(0)
    expect(woodDamage(core, '青芜浮生')).toBeCloseTo(194322 * 1.3, 2)
    expect(count(core, '木引青灵')).toBe(10)
    expect(woodDamage(core, '木引青灵')).toBe(7648 * 10)
    expect(core.lingYunValue).toBe(500)

    const secondCast = createCore(
      [{ id: CARD_IDS.qingWuFuSheng, level: 0 }],
      123,
      false,
      100,
    )
    secondCast.exec()
    expect(woodDamage(secondCast, '本体伤害扣减')).toBe(-200)
    expect(count(secondCast, '青芜浮生')).toBe(2)
  })

  it('木引青灵卡的全部效果作用于青芜浮生与苍木激化召唤的木引青灵（1 级 10s 攻 5 次，5 级 20s 攻 9 次，伤害合并并累加灵蕴值与减 CD）', () => {
    const core = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.muYinQingLing, level: 5 },
      ],
      25,
    )

    core.exec()

    expect(count(core, '木引青灵')).toBe(18)
    expect(woodDamage(core, '木引青灵')).toBe(7648 * 2.5 * 18)
    expect(core.lingYunValue).toBe(900)

    // 18 次攻击减少 18 秒 CD -> 第 102s 开始读条，第 104s 完成第二次冲击波
    const cdCore = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.muYinQingLing, level: 5 },
      ],
      105,
    )
    cdCore.exec()
    expect(count(cdCore, '青芜浮生')).toBe(2)

    // 苍木激化召唤 1 只木引青灵：1 级 10s 攻 5 次，5 级 20s 攻 9 次，每次累加 50 灵蕴值
    const actCore1 = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.muYinQingLing, level: 1 },
      ],
      0,
    )
    actCore1.addLingYunValue(10000)
    advanceQueue(actCore1, 12)
    expect(count(actCore1, '木引青灵')).toBe(5)
    expect(woodDamage(actCore1, '木引青灵')).toBe(7648 * 5)
    expect(actCore1.lingYunValue).toBe(250)

    const actCore5 = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.muYinQingLing, level: 5 },
      ],
      0,
    )
    actCore5.addLingYunValue(10000)
    advanceQueue(actCore5, 20)
    expect(count(actCore5, '木引青灵')).toBe(9)
    expect(woodDamage(actCore5, '木引青灵')).toBe(7648 * 2.5 * 9)
    expect(actCore5.lingYunValue).toBe(450)
  })

  it('苍木激化持续 6 秒共 6 跳及 3 次绽放，腐木瘴风 3 级 +20% 与等级倍率乘算，5 级在冲击波后 2/4/6 秒各触发 1 次', () => {
    const core = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.fuMuZhangFeng, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    advanceQueue(core, 6)

    expect(count(core, '苍木激化')).toBe(6)
    expect(count(core, '苍木激化-绽放')).toBe(3)
    expect(count(core, '腐木瘴风')).toBe(3)
    expect(woodDamage(core, '苍木激化')).toBeCloseTo(36608 * 1.2 * 6, 2)
    expect(woodDamage(core, '苍木激化-绽放')).toBeCloseTo(51532 * 1.2 * 3, 2)
    expect(woodDamage(core, '腐木瘴风')).toBeCloseTo(22036 * 2.5 * 1.2 * 3, 2)
    expect(core.lingYunValue).toBe(1500)

    // 验证 5 级冲击波后 2/4/6s 触发 3 次
    const skillCore = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.fuMuZhangFeng, level: 5 },
      ],
      7,
    )
    skillCore.exec()
    expect(count(skillCore, '腐木瘴风')).toBe(3)
  })

  it('碧藤缚灵单体命中 1 次，青芜冲击波不吃 3 级 10% 增伤、碧藤自身与 5 级 15 跳 DOT 吃得到且 5 级不吃等级倍率', () => {
    const core = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.biTengFuLing, level: 5 },
      ],
      16,
    )

    core.exec()

    expect(woodDamage(core, '青芜浮生')).toBe(194322)
    expect(count(core, '碧藤缚灵')).toBe(1)
    expect(woodDamage(core, '碧藤缚灵')).toBeCloseTo(107213 * 2.5 * 1.1, 2)
    expect(count(core, '碧藤缚灵-5级')).toBe(15)
    expect(woodDamage(core, '碧藤缚灵-5级')).toBeCloseTo(32256 * 15 * 1.1, 2)
    // 15*400 + 木引青灵 10*50 = 6500
    expect(core.lingYunValue).toBe(6500)
  })

  it('神木骰 1 级首次第 16 秒触发，3 级在 2/4/6 秒独立触发，5 级第 3 次（第 6 秒）伤害与灵蕴值均翻 3 倍并触发 10% 催化（2640 灵蕴值）', () => {
    const core1 = createCore([{ id: CARD_IDS.shenMuTou, level: 1 }], 16)
    core1.exec()
    expect(count(core1, '脉冲')).toBe(1)
    expect(woodDamage(core1, '脉冲')).toBe(48088)

    const core5 = createCore([{ id: CARD_IDS.shenMuTou, level: 5 }], 7)
    core5.exec()
    expect(count(core5, '脉冲')).toBe(3)
    // 2次普通(1x) + 1次强化(3x) = 5x
    expect(woodDamage(core5, '脉冲')).toBeCloseTo(48088 * 2.5 * 5, 2)
    // 800 + 800 + 800*3*1.1 = 4240
    expect(core5.lingYunValue).toBeCloseTo(4240)
  })

  it('裂地崩第 0 秒触发、3 秒后拍出直伤并累加 2000 灵蕴值，3 级回响 1 秒首跳共 15 跳不吃等级倍率，5 级冷却 30 秒', () => {
    const core = createCore([{ id: CARD_IDS.lieDiBeng, level: 5 }], 34)

    core.exec()

    // t=0 -> t=3 直伤；t=30 -> t=33 第二次直伤
    expect(count(core, '裂地崩')).toBe(2)
    expect(woodDamage(core, '裂地崩')).toBe(136288 * 2.5 * 2)
    // 第 1 次回响 t=4..18 共 15 跳，第 2 次直伤在 t=33（34s 模拟在 t=33 结束，尚未到 t=34）
    expect(count(core, '裂地崩-3级')).toBe(15)
    expect(woodDamage(core, '裂地崩-3级')).toBe(10024 * 15)
    expect(core.lingYunValue).toBe(4000)
  })
})
