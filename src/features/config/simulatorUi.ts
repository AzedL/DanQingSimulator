import { CARD_IDS, type CardId } from '../../kernel'
import lang from '../../lang/lang'

export type SimulatorTab = 'mock' | 'autoMock'

export const cardGroups = ['天火', '玄冰', '苍木', '神雷'] as const
export type CardGroup = (typeof cardGroups)[number]

export const skillCardIds: Record<CardGroup, CardId> = {
  天火: CARD_IDS.zhuoZhuoTianYan,
  玄冰: CARD_IDS.ningBingShuangHua,
  苍木: CARD_IDS.qingWuFuSheng,
  神雷: CARD_IDS.leiYouLingGuang,
}

export const elementJianXinShiIds: Record<CardGroup, CardId> = {
  天火: CARD_IDS.rongHuo,
  玄冰: CARD_IDS.shuangXue,
  苍木: CARD_IDS.zhanFang,
  神雷: CARD_IDS.leiJue,
}

export const genericJianXinShiIds: CardId[] = [
  CARD_IDS.cuiHua,
  CARD_IDS.dongCha,
  CARD_IDS.huanLing,
  CARD_IDS.gongMing,
]

export const AUTO_MOCK_JIAN_XIN_SHI = {
  recommended: 'recommended',
  all: 'all',
  none: 'none',
} as const

export type ManualJianXinShiSelection = CardId | ''
export type AutoMockJianXinShiSelection =
  | (typeof AUTO_MOCK_JIAN_XIN_SHI)[keyof typeof AUTO_MOCK_JIAN_XIN_SHI]
  | CardId

export interface CardSelectOption {
  value: CardId
  label: string
  group: CardGroup
}

export interface JianXinShiSelectOption {
  value: CardId
  label: string
  group: '通用' | CardGroup
}

export const skillList: CardSelectOption[] = [
  { value: skillCardIds.天火, label: '灼灼天炎', group: '天火' },
  { value: skillCardIds.玄冰, label: '凝冰霜华', group: '玄冰' },
  { value: skillCardIds.苍木, label: '青芜浮生', group: '苍木' },
  { value: skillCardIds.神雷, label: '雷佑灵光', group: '神雷' },
]

export const jianXinShiList: JianXinShiSelectOption[] = [
  { value: CARD_IDS.cuiHua, label: '灵蕴催化', group: '通用' },
  { value: CARD_IDS.dongCha, label: '灵蕴洞察', group: '通用' },
  { value: CARD_IDS.huanLing, label: '灵蕴唤灵', group: '通用' },
  { value: CARD_IDS.gongMing, label: '灵蕴共鸣', group: '通用' },
  { value: CARD_IDS.rongHuo, label: '天火熔火', group: '天火' },
  { value: CARD_IDS.shuangXue, label: '玄冰霜雪', group: '玄冰' },
  { value: CARD_IDS.zhanFang, label: '苍木绽放', group: '苍木' },
  { value: CARD_IDS.leiJue, label: '神雷雷决', group: '神雷' },
]

export function resolveAutoMockJianXinShiIds(
  selection: AutoMockJianXinShiSelection,
  group: CardGroup,
  level: number,
): (CardId | undefined)[] {
  if (level <= 0 || selection === AUTO_MOCK_JIAN_XIN_SHI.none) {
    return [undefined]
  }
  if (selection === AUTO_MOCK_JIAN_XIN_SHI.recommended) {
    return [...genericJianXinShiIds, elementJianXinShiIds[group]]
  }
  if (selection === AUTO_MOCK_JIAN_XIN_SHI.all) {
    return jianXinShiList.map((item) => item.value)
  }
  return [selection]
}

export const lingYunList: CardSelectOption[] = [
  { value: CARD_IDS.lieYanTuXi, label: '烈焰突袭', group: '天火' },
  { value: CARD_IDS.lieHuoLiaoYuan, label: '烈火燎原', group: '天火' },
  { value: CARD_IDS.baoYanRanKong, label: '爆焰燃空', group: '天火' },
  { value: CARD_IDS.chiYanTianHuan, label: '赤焰天环', group: '天火' },
  { value: CARD_IDS.shenHuoBengFa, label: '神火迸发', group: '天火' },
  { value: CARD_IDS.shuangHanPoLie, label: '霜寒破裂', group: '玄冰' },
  { value: CARD_IDS.linShuangHanYong, label: '凛霜寒涌', group: '玄冰' },
  { value: CARD_IDS.shuangCiHanYu, label: '霜刺寒雨', group: '玄冰' },
  { value: CARD_IDS.hanChaoBingYong, label: '寒潮冰涌', group: '玄冰' },
  { value: CARD_IDS.hanBingFengBao, label: '寒冰风暴', group: '玄冰' },
  { value: CARD_IDS.fuMuZhangFeng, label: '腐木瘴风', group: '苍木' },
  { value: CARD_IDS.biTengFuLing, label: '碧藤缚灵', group: '苍木' },
  { value: CARD_IDS.shenMuTou, label: '神木骰', group: '苍木' },
  { value: CARD_IDS.muYinQingLing, label: '木引青灵', group: '苍木' },
  { value: CARD_IDS.lieDiBeng, label: '裂地崩', group: '苍木' },
  { value: CARD_IDS.jiuXiaoLeiDong, label: '九霄雷动', group: '神雷' },
  { value: CARD_IDS.wuLeiZhu, label: '五雷珠', group: '神雷' },
  { value: CARD_IDS.jingLeiJi, label: '惊雷戟', group: '神雷' },
  { value: CARD_IDS.leiTingZhenJi, label: '雷霆震击', group: '神雷' },
  { value: CARD_IDS.leiBaoYunYong, label: '雷暴云涌', group: '神雷' },
]

export const lingYunLevelValues = Array.from({ length: 6 }).map(
  (_, level) => ({
    label: String(level),
    value: String(level),
  }),
)

export const tabValues: { value: SimulatorTab; label: string }[] = [
  { label: lang.autoMock, value: 'autoMock' },
  { label: lang.mock, value: 'mock' },
]
