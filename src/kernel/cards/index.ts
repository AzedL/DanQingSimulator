import type { Core } from '../core/Core'
import type { Card, CardId } from './Card'
import { CARD_IDS } from './cardIds'
import { ZhuoZhuoTianYan } from './fire/ZhuoZhuoTianYan'
import { BaoYanRanKong } from './fire/ly/BaoYanRanKong'
import { ChiYanTianHuan } from './fire/ly/ChiYanTianHuan'
import { LieHuoLiaoYuan } from './fire/ly/LieHuoLiaoYuan'
import { LieYanTuXi } from './fire/ly/LieYanTuXi'
import { ShenHuoBengFa } from './fire/ly/ShenHuoBengFa'
import { NingBingShuangHua } from './ice/NingBingShuangHua'
import { HanBingFengBao } from './ice/ly/HanBingFengBao'
import { HanChaoBingYong } from './ice/ly/HanChaoBingYong'
import { LinShuangHanYong } from './ice/ly/LinShuangHanYong'
import { ShuangCiHanYu } from './ice/ly/ShuangCiHanYu'
import { ShuangHanPoLie } from './ice/ly/ShuangHanPoLie'
import { CuiHua } from './jianxinshi/CuiHua'
import { DongCha } from './jianxinshi/DongCha'
import { GongMing } from './jianxinshi/GongMing'
import { HuanLing } from './jianxinshi/HuanLing'
import { LeiJue } from './jianxinshi/LeiJue'
import { RongHuo } from './jianxinshi/RongHuo'
import { ShuangXue } from './jianxinshi/ShuangXue'
import { ZhanFang } from './jianxinshi/ZhanFang'
import { LeiYouLingGuang } from './thunder/LeiYouLingGuang'
import { JingLeiJi } from './thunder/ly/JingLeiJi'
import { JiuXiaoLeiDong } from './thunder/ly/JiuXiaoLeiDong'
import { LeiBaoYunYong } from './thunder/ly/LeiBaoYunYong'
import { LeiTingZhenJi } from './thunder/ly/LeiTingZhenJi'
import { WuLeiZhu } from './thunder/ly/WuLeiZhu'
import { QingWuFuSheng } from './wood/QingWuFuSheng'
import { BiTengFuLing } from './wood/ly/BiTengFuLing'
import { FuMuZhangFeng } from './wood/ly/FuMuZhangFeng'
import { LieDiBeng } from './wood/ly/LieDiBeng'
import { MuYinQingLing } from './wood/ly/MuYinQingLing'
import { ShenMuTou } from './wood/ly/ShenMuTou'

export type CardConstructor = new (core: Core, level: number) => Card

export const TIAN_GONG_ENHANCEMENT_DAMAGE_BOOST_PER_LEVEL = 0.01
export const TIAN_GONG_DAMAGE_BOOST_PER_LEVEL = 0.002

export const TIAN_GONG_CARD_IDS = {
  fire: [
    CARD_IDS.lieYanTuXi,
    CARD_IDS.lieHuoLiaoYuan,
    CARD_IDS.baoYanRanKong,
    CARD_IDS.chiYanTianHuan,
    CARD_IDS.shenHuoBengFa,
  ],
  ice: [
    CARD_IDS.shuangHanPoLie,
    CARD_IDS.linShuangHanYong,
    CARD_IDS.shuangCiHanYu,
    CARD_IDS.hanChaoBingYong,
    CARD_IDS.hanBingFengBao,
  ],
  wood: [
    CARD_IDS.fuMuZhangFeng,
    CARD_IDS.biTengFuLing,
    CARD_IDS.shenMuTou,
    CARD_IDS.muYinQingLing,
    CARD_IDS.lieDiBeng,
  ],
  thunder: [
    CARD_IDS.jiuXiaoLeiDong,
    CARD_IDS.wuLeiZhu,
    CARD_IDS.jingLeiJi,
    CARD_IDS.leiTingZhenJi,
    CARD_IDS.leiBaoYunYong,
  ],
} as const

export const JIAN_XIN_SHI_CARD_IDS = [
  CARD_IDS.cuiHua,
  CARD_IDS.dongCha,
  CARD_IDS.huanLing,
  CARD_IDS.gongMing,
  CARD_IDS.rongHuo,
  CARD_IDS.shuangXue,
  CARD_IDS.zhanFang,
  CARD_IDS.leiJue,
] as const

export const SKILL_CARD_IDS = new Set<CardId>([
  CARD_IDS.zhuoZhuoTianYan,
  CARD_IDS.ningBingShuangHua,
  CARD_IDS.qingWuFuSheng,
  CARD_IDS.leiYouLingGuang,
])

// Fixed Active execution order (cross-element safe):
// 1. 通用-洞察 ticks before all skills so insight added at t=60/90/120 is ready when skills cast.
// 2. All t=0 buff-granting summons/storms (烈焰突袭/霜寒破裂/裂地崩/寒冰风暴) tick before all 4 skills
//    so cross-element builds receive 唤灵1 (+15%) and 霜雪3 (+15%) on t=0 skill hits.
// 3. All 4 active skills cast next (mounting 烈火燎原5 / 熔火3 / 碧藤缚灵3).
// 4. Remaining t=0/periodic damage cards (爆焰燃空/寒潮冰涌/神木骰/五雷珠/惊雷戟/雷暴云涌) tick after skills
//    so t=0 hits benefit from all active buffs.
export const cards: Record<CardId, CardConstructor> = {
  // 匠心石（主动洞察置顶）
  [CARD_IDS.dongCha]: DongCha,
  [CARD_IDS.cuiHua]: CuiHua,
  [CARD_IDS.huanLing]: HuanLing,
  [CARD_IDS.gongMing]: GongMing,
  [CARD_IDS.rongHuo]: RongHuo,
  [CARD_IDS.shuangXue]: ShuangXue,
  [CARD_IDS.zhanFang]: ZhanFang,
  [CARD_IDS.leiJue]: LeiJue,

  // t=0 挂全局增伤的主动召唤/风暴卡
  [CARD_IDS.lieYanTuXi]: LieYanTuXi,
  [CARD_IDS.shuangHanPoLie]: ShuangHanPoLie,
  [CARD_IDS.lieDiBeng]: LieDiBeng,
  [CARD_IDS.hanBingFengBao]: HanBingFengBao,

  // 4 个灵蕴主动技能
  [CARD_IDS.zhuoZhuoTianYan]: ZhuoZhuoTianYan,
  [CARD_IDS.ningBingShuangHua]: NingBingShuangHua,
  [CARD_IDS.qingWuFuSheng]: QingWuFuSheng,
  [CARD_IDS.leiYouLingGuang]: LeiYouLingGuang,

  // 其余主动周期卡
  [CARD_IDS.baoYanRanKong]: BaoYanRanKong,
  [CARD_IDS.hanChaoBingYong]: HanChaoBingYong,
  [CARD_IDS.shenMuTou]: ShenMuTou,
  [CARD_IDS.wuLeiZhu]: WuLeiZhu,
  [CARD_IDS.jingLeiJi]: JingLeiJi,
  [CARD_IDS.leiBaoYunYong]: LeiBaoYunYong,

  // 被动机巧石
  [CARD_IDS.lieHuoLiaoYuan]: LieHuoLiaoYuan,
  [CARD_IDS.chiYanTianHuan]: ChiYanTianHuan,
  [CARD_IDS.shenHuoBengFa]: ShenHuoBengFa,
  [CARD_IDS.linShuangHanYong]: LinShuangHanYong,
  [CARD_IDS.shuangCiHanYu]: ShuangCiHanYu,
  [CARD_IDS.biTengFuLing]: BiTengFuLing,
  [CARD_IDS.fuMuZhangFeng]: FuMuZhangFeng,
  [CARD_IDS.muYinQingLing]: MuYinQingLing,
  [CARD_IDS.jiuXiaoLeiDong]: JiuXiaoLeiDong,
  [CARD_IDS.leiTingZhenJi]: LeiTingZhenJi,
}

export function getCards(core: Core) {
  const options = new Map(
    core.coreOptions.cards.map((card) => [card.id, card.level]),
  )
  const instances: Card[] = []
  const entries = Object.entries(cards) as [CardId, CardConstructor][]

  entries.forEach(([id, CardClass]) => {
    const level = options.get(id)
    if (level === undefined) return
    if (!SKILL_CARD_IDS.has(id) && level <= 0) return

    instances.push(new CardClass(core, level))
  })

  return instances
}

export function applyTianGongDamageBoosts(core: Core) {
  const entries = Object.entries(TIAN_GONG_CARD_IDS) as [
    keyof typeof TIAN_GONG_CARD_IDS,
    readonly CardId[],
  ][]

  entries.forEach(([type, ids]) => {
    core[type].addBoost(getTianGongDamageBoost(core, ids))
  })
}

export function getTianGongDamageBoost(
  core: Core,
  ids: readonly CardId[],
) {
  const levels = new Map(
    core.coreOptions.cards.map((card) => [card.id, card.level]),
  )
  const totalLevel = ids.reduce(
    (total, id) => total + (levels.get(id) ?? 0),
    0,
  )

  const enhancementLevel = core.coreOptions.enhancementLevel ?? 0

  return (
    enhancementLevel * TIAN_GONG_ENHANCEMENT_DAMAGE_BOOST_PER_LEVEL +
    totalLevel * TIAN_GONG_DAMAGE_BOOST_PER_LEVEL
  )
}
