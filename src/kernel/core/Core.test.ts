import { afterEach, describe, expect, it, vi } from 'vitest'
import { cards } from '../cards'
import { Card, type CardId } from '../cards/Card'
import { CARD_IDS } from '../cards/cardIds'
import { Core, type CoreOptions } from './Core'

const TEST_CARD_IDS = {
  active: 'ly-test-active' as CardId,
  passive: 'ly-test-passive' as CardId,
  unselected: 'ly-test-unselected' as CardId,
}

function createOptions(duration = 1): CoreOptions {
  return {
    cards: [
      { id: TEST_CARD_IDS.passive, level: 2 },
      { id: TEST_CARD_IDS.active, level: 4 },
    ],
    duration,
    sustainedDps: 0,
    useRandom: false,
  }
}

const events: string[] = []

class ActiveTestCard extends Card {
  constructor(core: Core, level: number) {
    super(core, 'active', TEST_CARD_IDS.active, '主动测试卡片', level)
  }

  protected init() {}

  tick() {
    events.push('active')
    this.core.queue.enqueue(() => events.push('after-active'), 0.5)
  }

  reset() {
    events.push('reset-active')
  }
}

class PassiveTestCard extends Card {
  constructor(core: Core, level: number) {
    super(core, 'passive', TEST_CARD_IDS.passive, '被动测试卡片', level)
  }

  protected init() {}

  reset() {
    events.push('reset-passive')
  }
}

afterEach(() => {
  delete (cards as Record<string, unknown>)[TEST_CARD_IDS.active]
  delete (cards as Record<string, unknown>)[TEST_CARD_IDS.unselected]
  delete (cards as Record<string, unknown>)[TEST_CARD_IDS.passive]
  events.length = 0
  vi.restoreAllMocks()
})

describe('Core', () => {
  it('按 cards 对象顺序创建实例并建立 cardsMap 和 actions', () => {
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.active] = ActiveTestCard
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.passive] = PassiveTestCard

    const core = new Core(createOptions())

    expect([...core.cardsMap.keys()]).toEqual([
      TEST_CARD_IDS.active,
      TEST_CARD_IDS.passive,
    ])
    expect(core.cardsMap.get(TEST_CARD_IDS.active)?.level).toBe(4)
    expect(core.cardsMap.get(TEST_CARD_IDS.passive)?.level).toBe(2)
    expect(core.actions).toEqual([core.cardsMap.get(TEST_CARD_IDS.active)])
  })

  it('按 Queue 前半段、Active、Queue 后半段、Damage 的顺序执行', () => {
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.active] = ActiveTestCard
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.passive] = PassiveTestCard

    const core = new Core(createOptions())
    core.queue.enqueue(() => events.push('before-active'), 0.5)
    vi.spyOn(core.damage, 'commitTick').mockImplementation(() => {
      events.push('damage')
    })

    core.exec()

    expect(events).toEqual([
      'before-active',
      'active',
      'after-active',
      'damage',
    ])
  })

  it('按照 duration 执行指定次数', () => {
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.active] = ActiveTestCard

    const core = new Core(createOptions(2))
    core.exec()

    expect(events.filter((event) => event === 'active')).toHaveLength(2)
    expect(core.damage.output().tickCount).toBe(2)
  })

  it('忽略无法匹配的卡片选项和卡片类', () => {
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.unselected] =
      ActiveTestCard

    const core = new Core(createOptions())

    expect(core.cardsMap.size).toBe(0)
    expect(core.actions).toEqual([])
  })

  it('reset 按顺序清空 Queue、Damage、灵蕴值和全部卡片', () => {
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.active] = ActiveTestCard
    ;(cards as Record<string, unknown>)[TEST_CARD_IDS.passive] = PassiveTestCard

    const core = new Core(createOptions())
    const task = vi.fn()
    core.queue.enqueue(task, 0.5)
    core.addCatalysis(1)
    core.addLingYunValue(5000)
    core.fire.add(100, 1, '伤害', TEST_CARD_IDS.active)

    core.reset()
    core.queue.process(0.5)

    expect(task).not.toHaveBeenCalled()
    expect(core.damage.output().totalDamage).toBe(0)
    expect(core.lingYunValue).toBe(0)
    expect(core.catalysisLayers).toBe(0)
    expect(events).toEqual(['reset-active', 'reset-passive'])
  })

  it('异系卡片累积的灵蕴值满 10000 后触发当前所选技能对应的灵蕴激化并保留溢出', () => {
    const core = new Core({
      cards: [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.hanChaoBingYong, level: 5 },
      ],
      duration: 1,
      sustainedDps: 0,
      useRandom: false,
    })

    core.addLingYunValue(12500)
    expect(core.lingYunValue).toBe(2500)

    core.queue.process(2)
    expect(core.damage.output().countMap['天火激化']).toBe(1)
  })

  it('根据 enhancementLevel 增加默认系别增强效果', () => {
    const coreDefault = new Core({
      cards: [],
      duration: 1,
      sustainedDps: 0,
      useRandom: false,
    })
    coreDefault.fire.add(100, 1, '测试')
    expect(coreDefault.damage.output().totalDamage).toBe(100)

    const coreWithEnhance = new Core({
      cards: [],
      duration: 1,
      sustainedDps: 0,
      useRandom: false,
      enhancementLevel: 3,
    })
    coreWithEnhance.fire.add(100, 1, '测试')
    expect(coreWithEnhance.damage.output().totalDamage).toBeCloseTo(103)
  })

  it('skillEfficiency 归一化到 25%-100%，影响火/冰主动技和木/雷主动技直伤（不影响木引青灵与连锁闪电）', () => {
    const lowCore = new Core({
      cards: [{ id: CARD_IDS.zhuoZhuoTianYan, level: 0 }],
      duration: 6,
      sustainedDps: 0,
      useRandom: false,
      skillEfficiency: 0.1,
    })
    expect(lowCore.skillEfficiency).toBe(0.25)
    lowCore.exec()
    expect(lowCore.damage.output().damageMap['灼灼天炎']).toBeCloseTo(
      (167252 * 5 + 325214) * 0.25,
      2,
    )

    const highCore = new Core({
      cards: [{ id: CARD_IDS.ningBingShuangHua, level: 0 }],
      duration: 4,
      sustainedDps: 0,
      useRandom: false,
      skillEfficiency: 1.5,
    })
    expect(highCore.skillEfficiency).toBe(1)
    highCore.exec()
    expect(highCore.damage.output().damageMap['凝冰霜华']).toBe(114286 * 7)

    const iceHalf = new Core({
      cards: [{ id: CARD_IDS.ningBingShuangHua, level: 0 }],
      duration: 4,
      sustainedDps: 0,
      useRandom: false,
      skillEfficiency: 0.5,
    })
    iceHalf.exec()
    expect(iceHalf.damage.output().damageMap['凝冰霜华']).toBeCloseTo(
      114286 * 7 * 0.5,
      2,
    )

    const woodCore = new Core({
      cards: [{ id: CARD_IDS.qingWuFuSheng, level: 0 }],
      duration: 12,
      sustainedDps: 0,
      useRandom: false,
      skillEfficiency: 0.25,
    })
    woodCore.exec()
    expect(woodCore.damage.output().damageMap['青芜浮生']).toBeCloseTo(
      194322 * 0.25,
      2,
    )
    expect(woodCore.damage.output().damageMap['木引青灵']).toBe(7648 * 10)

    const thunderCore = new Core({
      cards: [{ id: CARD_IDS.leiYouLingGuang, level: 0 }],
      duration: 11,
      sustainedDps: 0,
      useRandom: false,
      skillEfficiency: 0.25,
    })
    thunderCore.exec()
    expect(thunderCore.damage.output().damageMap['雷佑灵光']).toBeCloseTo(
      216000 * 0.25,
      2,
    )
    expect(thunderCore.damage.output().damageMap['连锁闪电']).toBeCloseTo(
      64800 * 0.55 * 5,
      2,
    )
  })
})
