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

function iceDamage(core: Core, key: string) {
  const value = core.damage.output().damageMap[key] ?? 0
  if (key === '本体伤害扣减') return value

  return Number(
    (
      value /
      (1 + getTianGongDamageBoost(core, TIAN_GONG_CARD_IDS.ice))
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

describe('玄冰系 v3', () => {
  it('凝冰霜华 4 秒引导造成 7 段伤害并逐段累加 600 灵蕴值（共 4200）', () => {
    const core = createCore(
      [{ id: CARD_IDS.ningBingShuangHua, level: 0 }],
      4,
      false,
      100,
    )

    core.exec()

    expect(iceDamage(core, '本体伤害扣减')).toBe(-400)
    expect(count(core, '凝冰霜华')).toBe(7)
    expect(iceDamage(core, '凝冰霜华')).toBe(114286 * 7)
    expect(core.lingYunValue).toBe(4200)
  })

  it('玄冰激化分为玄冰激化与玄冰激化·冻结，2 秒内重复触发会提前结算上一次冻结', () => {
    const core = createCore(
      [{ id: CARD_IDS.ningBingShuangHua, level: 0 }],
      0,
    )

    core.addLingYunValue(10000)
    expect(count(core, '玄冰激化')).toBe(1)
    expect(count(core, '玄冰激化·冻结')).toBe(0)

    core.queue.process(1)
    core.addLingYunValue(10000)
    // 提前结算前一次冻结，且新激化立即造成第一段
    expect(count(core, '玄冰激化')).toBe(2)
    expect(count(core, '玄冰激化·冻结')).toBe(1)

    core.queue.process(2)
    expect(count(core, '玄冰激化·冻结')).toBe(2)
    expect(iceDamage(core, '玄冰激化')).toBe(109754 * 2)
    expect(iceDamage(core, '玄冰激化·冻结')).toBe(135327 * 2)
  })

  it('霜寒破裂伤害名称为玄冰风暴，按 1/1.5/2/2.5 秒结算 4 次，3 级凝冰霜华 7 段减 35 秒 CD 且不保留溢出，5 级开始施法独立触发', () => {
    const core = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.shuangHanPoLie, level: 5 },
      ],
      9,
    )

    core.exec()

    // t=0 周期触发(1) + t=0 5级独立触发(2) + t=5 减CD后触发(3)，每次 20 次命中共 60 次
    expect(count(core, '玄冰风暴')).toBe(60)
    expect(iceDamage(core, '玄冰风暴')).toBeCloseTo(127420 * 2.5 * 3, 2)
  })

  it('凛霜寒涌按固定 2 秒、5 秒时间轴结算，不受重复激化冻结提前影响；3 级由冻结累加 3000 灵蕴值', () => {
    const core = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.linShuangHanYong, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    core.queue.process(1)
    core.addLingYunValue(10000)
    // 冻结提前结算并由冻结累加 3000，此时第 1 次凛霜寒涌尚未到 2 秒
    expect(core.lingYunValue).toBe(3000)
    expect(count(core, '凛霜寒涌')).toBe(0)

    core.queue.process(5)
    expect(count(core, '凛霜寒涌')).toBe(4)
    expect(iceDamage(core, '凛霜寒涌')).toBe(72378 * 2.5 * 4)
    expect(core.lingYunValue).toBe(6000)
  })

  it('霜刺寒雨 3 级在冻结瞬间挂灵蕴催化（加成同帧冻结 3000 灵蕴值为 3300），仅 5 级对两段激化均生效 +50%', () => {
    const core4 = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.shuangCiHanYu, level: 4 },
        { id: CARD_IDS.linShuangHanYong, level: 3 },
      ],
      0,
    )
    core4.addLingYunValue(10000)
    advanceQueue(core4, 3)
    expect(iceDamage(core4, '玄冰激化')).toBe(109754)
    expect(iceDamage(core4, '玄冰激化·冻结')).toBe(135327)
    expect(core4.lingYunValue).toBeCloseTo(3300)

    const core5 = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.shuangCiHanYu, level: 5 },
      ],
      0,
    )
    core5.addLingYunValue(10000)
    advanceQueue(core5, 3)
    expect(iceDamage(core5, '玄冰激化')).toBeCloseTo(109754 * 1.5, 2)
    expect(iceDamage(core5, '玄冰激化·冻结')).toBeCloseTo(135327 * 1.5, 2)
    expect(iceDamage(core5, '霜刺寒雨')).toBe(95955 * 2.5)
    expect(count(core5, '霜刺寒雨')).toBe(5)
  })

  it('寒潮冰涌 5 级在凝冰霜华期间额外释放 4 道且所有寒潮均累加 2000 灵蕴值，3 级与洞察乘算', () => {
    const core = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.hanChaoBingYong, level: 5 },
      ],
      4,
    )
    core.damage.addInsight(5)

    core.exec()

    // t=0 周期 1 道 + 凝冰期间 4 道 = 5 道
    expect(count(core, '寒潮冰涌')).toBe(5)
    expect(iceDamage(core, '寒潮冰涌')).toBe(71930 * 2.5 * 5)
    expect(iceDamage(core, '凝冰霜华')).toBeCloseTo(
      114286 * 7 * 1.3 * 1.15,
      2,
    )
    // 5 道 * 2000 + 凝冰 4200 = 14200 -> 1 次激化剩 4200
    expect(count(core, '玄冰激化')).toBe(1)
    expect(core.lingYunValue).toBe(4200)
  })

  it('寒冰风暴第 0 秒立即触发且第 0 秒首跳，1 级共 7 跳、5 级共 11 跳累加 3300 灵蕴值且碎裂不吃等级倍率', () => {
    const core1 = createCore([{ id: CARD_IDS.hanBingFengBao, level: 1 }], 7)
    core1.exec()
    expect(count(core1, '寒冰风暴')).toBe(7)
    expect(iceDamage(core1, '寒冰风暴')).toBe(15370 * 7)

    const core5 = createCore([{ id: CARD_IDS.hanBingFengBao, level: 5 }], 11)
    core5.exec()
    expect(count(core5, '寒冰风暴')).toBe(11)
    expect(iceDamage(core5, '寒冰风暴')).toBe(15370 * 2.5 * 11)
    expect(count(core5, '寒冰风暴-5级')).toBeCloseTo(5.5)
    expect(iceDamage(core5, '寒冰风暴-5级')).toBeCloseTo(54509 * 5.5, 2)
    expect(core5.lingYunValue).toBe(3300)
  })
})
