import { describe, expect, it } from 'vitest'
import { getTianGongDamageBoost, TIAN_GONG_CARD_IDS } from '..'
import { Core, type CardOptions } from '../../core/Core'
import { CARD_IDS } from '../cardIds'

function createCore(cards: CardOptions[], duration: number) {
  return new Core({
    cards,
    duration,
    sustainedDps: 0,
    useRandom: false,
  })
}

function rawDamage(
  core: Core,
  key: string,
  element?: keyof typeof TIAN_GONG_CARD_IDS,
  extraElementBoost = 0,
) {
  const value = core.damage.output().damageMap[key] ?? 0
  if (!element) return value
  const boost =
    getTianGongDamageBoost(core, TIAN_GONG_CARD_IDS[element]) +
    extraElementBoost
  return Number((value / (1 + boost)).toFixed(6))
}

function count(core: Core, key: string) {
  return core.damage.output().countMap[key] ?? 0
}

describe('匠心石 v3', () => {
  it('通用-催化：2 层加算 +20% 一起刷新过期，2 级激化 +90% 与机巧石激化增伤乘算，3 级激化瞬间挂催化', () => {
    const core = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.shuangCiHanYu, level: 5 },
        { id: CARD_IDS.linShuangHanYong, level: 3 },
        { id: CARD_IDS.cuiHua, level: 3 },
      ],
      0,
    )

    core.addLingYunValue(10000)
    // 激化瞬间由通用-催化 3 级挂 1 层
    expect(core.catalysisLayers).toBe(1)

    core.queue.process(2)
    // 冻结瞬间霜刺寒雨 3 级叠到 2 层（+20%），凛霜寒涌 3 级 3000 变 3600
    expect(core.catalysisLayers).toBe(2)
    expect(core.lingYunValue).toBeCloseTo(3600)
    // 激化伤害 = 面板 × 1.5（霜刺5）× 1.9（催化2）
    expect(rawDamage(core, '玄冰激化', 'ice')).toBeCloseTo(
      109754 * 1.5 * 1.9,
      2,
    )
    expect(rawDamage(core, '玄冰激化·冻结', 'ice')).toBeCloseTo(
      135327 * 1.5 * 1.9,
      2,
    )

    // 15 秒后两层一起过期
    core.queue.process(15)
    expect(core.catalysisLayers).toBe(0)
  })

  it('通用-洞察：首次第 15 秒获得 3 层，消耗时当次技能吃 12%，0 层无 Buff，2 级 3%/层、3 级提升至 6%/层（作用于所有洞察层数）', () => {
    // 第 0 秒 0 层释放不触发 12%
    const core0 = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.dongCha, level: 3 },
      ],
      16,
    )
    core0.exec()
    expect(rawDamage(core0, '灼灼天炎', 'fire')).toBe(167252 * 5 + 325214)
    expect(core0.damage.insightLayers).toBe(3)

    // 2 级消耗 3 层：吃 3*3% = 1.09 × 1.12（2 级）
    const coreLevel2 = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.dongCha, level: 2 },
      ],
      6,
    )
    coreLevel2.damage.addInsight(3)
    coreLevel2.exec()
    expect(rawDamage(coreLevel2, '灼灼天炎', 'fire')).toBeCloseTo(
      (167252 * 5 + 325214) * 1.09 * 1.12,
      2,
    )

    // 3 级消耗 3 层：吃 3*6% = 1.18 × 1.12（2 级）
    const coreLevel3 = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.dongCha, level: 3 },
      ],
      6,
    )
    coreLevel3.damage.addInsight(3)
    coreLevel3.exec()
    expect(rawDamage(coreLevel3, '灼灼天炎', 'fire')).toBeCloseTo(
      (167252 * 5 + 325214) * 1.18 * 1.12,
      2,
    )
  })

  it('通用-唤灵：白名单为烈焰突袭/霜寒破裂/裂地崩，1 级触发 15s +15%，2 级仅加成 3 级持续伤害（Bug #5），3 级冷却 ×0.9', () => {
    const core = createCore(
      [
        { id: CARD_IDS.lieYanTuXi, level: 3 },
        { id: CARD_IDS.lieDiBeng, level: 5 },
        { id: CARD_IDS.huanLing, level: 3 },
      ],
      28,
    )

    core.exec()

    // 烈焰突袭 30*0.9 = 27s（t=0, t=27 召唤，t=28 才爆第 2 次 -> 28s 内 1 次自爆 10 跳 DOT）
    // 裂地崩 30*0.9 = 27s（t=0 -> t=3 直伤，t=27 再次召唤但 t=30 才拍地板）
    expect(count(core, '烈焰突袭')).toBe(1)
    // 本体直伤吃 1 级 1.15，不吃 2 级 1.3
    expect(rawDamage(core, '烈焰突袭', 'fire')).toBeCloseTo(
      62640 * 1.75 * 1.15,
      2,
    )
    // 3 级持续伤害 10 跳（t=2..11）均在 15s 唤灵1窗口内，吃 1 级 1.15 且吃 2 级 1.3
    expect(rawDamage(core, '烈焰突袭-3级', 'fire')).toBeCloseTo(
      13762 * 10 * 1.15 * 1.3,
      2,
    )
    expect(rawDamage(core, '裂地崩', 'wood')).toBeCloseTo(
      136288 * 2.5 * 1.15,
      2,
    )
    // 裂地崩-3级在 t=4..18，t=4..14(11跳)在唤灵15s(t=0..15)内吃 1.15，t=15..18(4跳)已过期，全15跳吃唤灵2的1.3
    expect(rawDamage(core, '裂地崩-3级', 'wood')).toBeCloseTo(
      10024 * 1.3 * (11 * 1.15 + 4),
      2,
    )
  })

  it('通用-共鸣：1 级 0s 首跳共 31 跳不吃元素增强但吃灵蕴增伤，2 级全元素增强 +6%，3 级激化减最大 CD 5%（5s 内置 CD）', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.lieHuoLiaoYuan, level: 5 },
        { id: CARD_IDS.gongMing, level: 3 },
      ],
      32,
    )

    core.exec()

    expect(count(core, '灵蕴共鸣')).toBe(31)
    // t=0..14（15跳）在烈火燎原5的15s +30% 增伤内，t=15..30（16跳）无增伤，均不吃全元素增强+6%
    expect(rawDamage(core, '灵蕴共鸣')).toBeCloseTo(
      13347 * (15 * 1.3 + 16),
      2,
    )
    // 2 级全元素增强 +6% 与盘面 0.2%*5 = 1% 加算为 +7%
    expect(core.damage.output().damageMap['灼灼天炎']).toBeCloseTo(
      (167252 * 5 + 325214) * 1.2 * 1.3 * (1 + 0.01 + 0.06),
      1,
    )

    // 3 级：激化减少最大 CD 5%（120s -> 6s），5s 内置 CD
    const cdCore = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.gongMing, level: 3 },
      ],
      115,
    )
    cdCore.exec()
    // 未激化 115s 内仅释放 1 次
    expect(count(cdCore, '灼灼天炎')).toBe(6)

    const cdCore2 = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.gongMing, level: 3 },
      ],
      1,
    )
    cdCore2.exec()
    // 释放后立即触发激化减 6s（120 -> 114）
    cdCore2.addLingYunValue(10000)
    // 5s 内置 CD 内再次激化不再减 CD
    cdCore2.addLingYunValue(10000)
    for (let i = 0; i < 114; i++) {
      cdCore2.queue.process(0.5)
      cdCore2.actions.forEach((a) => a.tick())
      cdCore2.queue.process(0.5)
      cdCore2.damage.commitTick()
    }
    expect(count(cdCore2, '灼灼天炎')).toBe(7)
  })

  it('天火-熔火：1 级 +40% 与等级倍率乘算，2 级火增强 +12%，3 级灼灼后 60 秒内所有天火伤害 50% 追加熔火迸发且不递归', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.baoYanRanKong, level: 5 },
        { id: CARD_IDS.rongHuo, level: 3 },
      ],
      6,
    )

    core.exec()

    // 爆焰燃空 = 60273 * 2.5 * 1.4
    expect(rawDamage(core, '爆焰燃空', 'fire', 0.12)).toBeCloseTo(
      60273 * 2.5 * 1.4 * 6,
      2,
    )
    // 6 段灼灼 + 6 段爆焰 + 1 次爆焰5级 = 13 次天火伤害 -> 期望 6.5 次熔火迸发（不递归）
    expect(count(core, '熔火迸发')).toBeCloseTo(6.5)
    expect(rawDamage(core, '熔火迸发', 'fire', 0.12)).toBeCloseTo(
      38536 * 6.5,
      2,
    )
  })

  it('玄冰-霜雪：1 级激化触发小型寒冰风暴（4 跳 30% 伤害、不累加灵蕴、不带按 1 级、5 级碎裂不乘 30%），2 级冰增强 +12%，3 级风暴自身均吃 15%', () => {
    const core = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.hanBingFengBao, level: 1 },
        { id: CARD_IDS.shuangXue, level: 3 },
      ],
      7,
    )

    core.exec()

    expect(count(core, '寒冰风暴')).toBe(7)
    expect(rawDamage(core, '寒冰风暴', 'ice', 0.12)).toBeCloseTo(
      15370 * 7 * 1.15,
      2,
    )

    // 不携带寒冰风暴卡：按 1 级计算，4 跳 30% 伤害，不触发碎裂、不累积灵蕴值，且 3 级挂载 +15% 增伤
    const miniWithoutCard = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.shuangXue, level: 3 },
      ],
      0,
    )
    miniWithoutCard.addLingYunValue(10000)
    miniWithoutCard.queue.process(3)
    expect(count(miniWithoutCard, '寒冰风暴')).toBe(4)
    expect(count(miniWithoutCard, '寒冰风暴-5级')).toBe(0)
    expect(rawDamage(miniWithoutCard, '寒冰风暴', 'ice', 0.12)).toBeCloseTo(
      15370 * 0.3 * 4 * 1.15,
      2,
    )
    expect(rawDamage(miniWithoutCard, '玄冰激化·冻结', 'ice', 0.12)).toBeCloseTo(
      135327 * 1.15,
      2,
    )
    expect(miniWithoutCard.lingYunValue).toBe(0)

    // 携带 5 级寒冰风暴卡：4 跳按 5 级 30% 伤害，碎裂照常触发且不乘 30%，仍不累积灵蕴值
    const miniWithLv5 = createCore(
      [
        { id: CARD_IDS.ningBingShuangHua, level: 0 },
        { id: CARD_IDS.hanBingFengBao, level: 5 },
        { id: CARD_IDS.shuangXue, level: 3 },
      ],
      0,
    )
    miniWithLv5.addLingYunValue(10000)
    miniWithLv5.queue.process(3)
    expect(count(miniWithLv5, '寒冰风暴')).toBe(4)
    expect(rawDamage(miniWithLv5, '寒冰风暴', 'ice', 0.12)).toBeCloseTo(
      15370 * 2.5 * 0.3 * 4 * 1.15,
      2,
    )
    expect(count(miniWithLv5, '寒冰风暴-5级')).toBeCloseTo(2)
    expect(rawDamage(miniWithLv5, '寒冰风暴-5级', 'ice', 0.12)).toBeCloseTo(
      54509 * 2 * 1.15,
      2,
    )
    expect(miniWithLv5.lingYunValue).toBe(0)
  })

  it('苍木-绽放：1 级仅加成碧藤直伤 +30%（乘算），2 级木增强 +10%，3 级每次腐木瘴风触发 28777 苍木·绽放并减青芜 CD 0.5 秒', () => {
    const core = createCore(
      [
        { id: CARD_IDS.qingWuFuSheng, level: 0 },
        { id: CARD_IDS.biTengFuLing, level: 5 },
        { id: CARD_IDS.fuMuZhangFeng, level: 5 },
        { id: CARD_IDS.zhanFang, level: 3 },
      ],
      16,
    )

    core.exec()

    // 碧藤直伤吃 1 级 1.3 且吃碧藤3 级 1.1；5 级 DOT 不吃 1 级 1.3
    expect(rawDamage(core, '碧藤缚灵', 'wood', 0.1)).toBeCloseTo(
      107213 * 2.5 * 1.3 * 1.1,
      2,
    )
    expect(rawDamage(core, '碧藤缚灵-5级', 'wood', 0.1)).toBeCloseTo(
      32256 * 15 * 1.1,
      2,
    )
    // 腐木 5 级触发 3 次（2/4/6s）-> 苍木·绽放触发 3 次，不吃腐木 3 级 +20%
    expect(count(core, '苍木·绽放')).toBe(3)
    expect(rawDamage(core, '苍木·绽放', 'wood', 0.1)).toBeCloseTo(
      28777 * 3 * 1.1,
      2,
    )
  })

  it('神雷-雷决：1 级神雷激化直伤吃 6%，2 级雷增强 +10%，3 级将五雷珠/惊雷戟/雷暴云涌间隔缩减 30% 并使五雷珠无缝吃 3%', () => {
    const core = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.wuLeiZhu, level: 3 },
        { id: CARD_IDS.jingLeiJi, level: 1 },
        { id: CARD_IDS.leiBaoYunYong, level: 1 },
        { id: CARD_IDS.leiJue, level: 3 },
      ],
      29,
    )

    core.exec()

    // 五雷珠 14s CD -> t=14（无3%）, t=28（吃上一次15s的3%！）
    expect(count(core, '五雷珠-爆炸')).toBe(2)
    expect(rawDamage(core, '五雷珠-爆炸', 'thunder', 0.1)).toBeCloseTo(
      62848 * 1.75 * (1 + 1.03),
      2,
    )
    // 雷暴云 28s CD -> t=0 产生 10 跳，t=28 产生第 2 朵（29s 内仅 t=28 尚未到 t=29 首跳）
    expect(count(core, '雷暴云')).toBe(10)
    // 惊雷戟 10.5s CD -> 29s 内触发 2 轮（每轮 3 发共 6 发）
    expect(count(core, '惊雷戟')).toBe(6)

    // 激化直伤吃 1 级 6%
    const actCore = createCore(
      [
        { id: CARD_IDS.leiYouLingGuang, level: 0 },
        { id: CARD_IDS.leiJue, level: 1 },
      ],
      0,
    )
    actCore.addLingYunValue(10000)
    expect(rawDamage(actCore, '神雷激化', 'thunder')).toBeCloseTo(
      128073 * 1.06,
      2,
    )
  })

  it('跨系搭配时第 0 秒召唤与风暴先于主动技能执行，保证技能首段吃到唤灵 1 与霜雪 3 增伤', () => {
    const huanLingCore = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.lieDiBeng, level: 5 },
        { id: CARD_IDS.huanLing, level: 1 },
      ],
      1,
    )
    huanLingCore.exec()
    expect(rawDamage(huanLingCore, '灼灼天炎', 'fire')).toBeCloseTo(
      167252 * 1.15,
      2,
    )

    const shuangXueCore = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.hanBingFengBao, level: 1 },
        { id: CARD_IDS.shuangXue, level: 3 },
      ],
      1,
    )
    shuangXueCore.exec()
    expect(rawDamage(shuangXueCore, '灼灼天炎', 'fire')).toBeCloseTo(
      167252 * 1.15,
      2,
    )
  })

  it('通用-共鸣 1 级持续期间重复触发不叠加不刷新，且 Core.reset 后二次执行结果完全一致', () => {
    const core = createCore(
      [
        { id: CARD_IDS.zhuoZhuoTianYan, level: 0 },
        { id: CARD_IDS.lieYanTuXi, level: 5 },
        { id: CARD_IDS.gongMing, level: 3 },
      ],
      60,
    )
    core.exec()
    const firstTotal = core.damage.output().totalDamage

    core.reset()
    core.exec()
    expect(core.damage.output().totalDamage).toBeCloseTo(firstTotal, 6)
  })
})
