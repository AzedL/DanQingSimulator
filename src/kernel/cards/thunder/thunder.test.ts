import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTianGongDamageBoost, TIAN_GONG_CARD_IDS } from '..'
import { Core, type CardOptions } from '../../core/Core'
import { CARD_IDS } from '../cardIds'
import type { JingLeiJi } from './ly/JingLeiJi'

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

function thunderDamage(core: Core, key: string) {
  const value = core.damage.output().damageMap[key] ?? 0
  if (key === '本体伤害扣减') return value

  return Number(
    (
      value /
      (1 + getTianGongDamageBoost(core, TIAN_GONG_CARD_IDS.thunder))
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

describe('神雷系 v3', () => {
  it('雷佑灵光开局预读立刻震击（吃洞察），2/4/6/8/10 秒触发 5 次连锁闪电（实测 55% 伤害，不吃洞察，共 7500 灵蕴值）', () => {
    const core = createCore(
      [{ id: CARD_IDS.leiYouLingGuang, level: 0 }],
      11,
      false,
      100,
    )
    core.damage.addInsight(10)

    core.exec()

    expect(thunderDamage(core, '本体伤害扣减')).toBe(0)
    expect(thunderDamage(core, '雷佑灵光')).toBeCloseTo(216000 * 1.3, 2)
    expect(count(core, '连锁闪电')).toBe(5)
    expect(thunderDamage(core, '连锁闪电')).toBeCloseTo(64800 * 0.55 * 5, 2)
    expect(core.lingYunValue).toBe(7500)
  })

  it('神雷激化即时造成直伤并刷新 30 秒持续伤害，单体重复触发仅造成 1 次直伤', () => {
    const core = createCore(
      [{ id: CARD_IDS.leiYouLingGuang, level: 0 }],
      0,
    )

    core.addLingYunValue(10000)
    advanceQueue(core, 10)
    expect(count(core, '神雷激化')).toBe(1)
    expect(count(core, '神雷激化-持续')).toBe(10)

    core.addLingYunValue(10000)
    expect(count(core, '神雷激化')).toBe(2)

    advanceQueue(core, 30)
    expect(count(core, '神雷激化-持续')).toBe(40)
    expect(thunderDamage(core, '神雷激化')).toBe(128073 * 2)
    expect(thunderDamage(core, '神雷激化-持续')).toBe(7274 * 40)
  })

  it('九霄雷动触发激化时先挂灵蕴催化，再按 1/2/3/4 秒落雷并每道累加 400 灵蕴值（吃催化）', () => {
    const core = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.jiuXiaoLeiDong, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    expect(core.catalysisLayers).toBe(1)

    core.queue.process(4)
    expect(count(core, '九霄雷动')).toBe(4)
    expect(thunderDamage(core, '九霄雷动')).toBe(19652 * 2.5 * 4)
    // 4 道 * 400 * 1.1 = 1760
    expect(core.lingYunValue).toBeCloseTo(1760)
  })

  it('五雷珠首次第 20 秒触发，引爆不吃本次 3%（持续 15 秒），5 级 6 跳 DOT 不吃等级倍率且每跳累加 200 灵蕴值', () => {
    const core = createCore([{ id: CARD_IDS.wuLeiZhu, level: 5 }], 27)

    core.exec()

    expect(count(core, '五雷珠-爆炸')).toBe(1)
    expect(thunderDamage(core, '五雷珠-爆炸')).toBe(62848 * 2.5)
    expect(count(core, '五雷珠')).toBe(6)
    expect(thunderDamage(core, '五雷珠')).toBeCloseTo(18454 * 6 * 1.03, 2)
    expect(core.lingYunValue).toBe(1200)
  })

  it('惊雷戟首次第 15 秒发射 6 发，5 级在雷佑灵光 5 次闪电链期间独立额外发射 30 发并每发累加 300 灵蕴值', () => {
    const core = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.jingLeiJi, level: 5 },
      ],
      16,
    )

    core.exec()

    // 5 次闪电链 * 6 发 (30) + t=15 周期 6 发 = 36 发
    expect(count(core, '惊雷戟')).toBe(36)
    expect(thunderDamage(core, '惊雷戟')).toBe(4762 * 2.5 * 36)
    // 闪电链 7500 + 惊雷戟 36*300 = 18300 -> 1 次激化剩 8300
    expect(count(core, '神雷激化')).toBe(1)
    expect(core.lingYunValue).toBe(8300)
  })

  it('雷霆震击 3 级每 0.5 秒 1 跳共 60 跳，5 级在结束与激化覆盖时均触发 81918 爆炸并累加 200 灵蕴值', () => {
    const core = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.leiTingZhenJi, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    advanceQueue(core, 10)
    expect(count(core, '雷霆震击')).toBe(20)
    expect(count(core, '雷霆震击-5级')).toBe(0)

    // 激化覆盖立刻触发前一次 5 级爆炸
    core.addLingYunValue(10000)
    expect(count(core, '雷霆震击-5级')).toBe(1)
    expect(core.lingYunValue).toBe(200)

    advanceQueue(core, 30)
    expect(count(core, '雷霆震击')).toBe(80)
    expect(count(core, '雷霆震击-5级')).toBe(2)
    expect(thunderDamage(core, '雷霆震击-5级')).toBe(81918 * 2)
  })

  it('雷暴云涌第 0 秒立即触发，1 级 10 跳、3 级 16 跳，5 级与雷佑灵光同步生成独立双云且各累加 3200 灵蕴值', () => {
    const core1 = createCore([{ id: CARD_IDS.leiBaoYunYong, level: 1 }], 11)
    core1.exec()
    expect(count(core1, '雷暴云')).toBe(10)
    expect(thunderDamage(core1, '雷暴云')).toBe(9098 * 10)

    const core5 = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.leiBaoYunYong, level: 5 },
      ],
      11,
    )
    core5.exec()
    expect(count(core5, '雷暴云')).toBe(16)
    expect(count(core5, '雷暴云-5级')).toBe(16)
    expect(thunderDamage(core5, '雷暴云')).toBe(9098 * 2.5 * 16)
    expect(thunderDamage(core5, '雷暴云-5级')).toBe(9098 * 2.5 * 16)
    // 雷佑 7500 + 两朵云 3200*2 = 13900 -> 1 次激化剩 3900
    expect(count(core5, '神雷激化')).toBe(1)
    expect(core5.lingYunValue).toBe(3900)
  })

  it('神雷激化覆盖时九霄雷动先挂灵蕴催化，同帧雷霆震击 5 级爆炸的 200 灵蕴值吃到催化', () => {
    const core = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.jiuXiaoLeiDong, level: 3 },
        { id: CARD_IDS.leiTingZhenJi, level: 5 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    // 推进 16 秒使第一次催化（15s）过期，此时雷霆震击（30s）仍在持续
    advanceQueue(core, 16)
    expect(core.catalysisLayers).toBe(0)
    const beforeValue = core.lingYunValue

    // 再次激化覆盖：九霄雷动 3 级先挂催化，随后雷霆震击 5 级爆炸累加 200 * 1.1 = 220
    core.addLingYunValue(10000 - beforeValue)
    expect(core.catalysisLayers).toBe(1)
    expect(core.lingYunValue).toBeCloseTo(220)
  })

  it('惊雷戟逐发实时累加灵蕴值，同轮中途触发神雷激化后剩余发数立刻享受雷决与九霄催化', () => {
    const direct = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.jingLeiJi, level: 5 },
        { id: CARD_IDS.jiuXiaoLeiDong, level: 3 },
        { id: CARD_IDS.leiJue, level: 1 },
      ],
      0,
    )
    direct.addLingYunValue(9700)
    ;(direct.cardsMap.get(CARD_IDS.jingLeiJi) as JingLeiJi).onChainLightning()

    // 第 1 发不吃雷决 6%，后 5 发吃雷决 6%
    expect(thunderDamage(direct, '惊雷戟')).toBeCloseTo(
      4762 * 2.5 * (1 + 5 * 1.06),
      2,
    )
    // 第 1 发凑满 10000 触发激化，后 5 发每发 300 * 1.1 = 330 -> 1650
    expect(direct.lingYunValue).toBeCloseTo(1650)
  })
})
