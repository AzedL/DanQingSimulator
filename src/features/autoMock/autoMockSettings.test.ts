import { describe, expect, it } from 'vitest'
import { CARD_IDS } from '../../kernel'
import {
  AUTO_MOCK_RECOMMENDED_WHITELIST,
  mergeAutoMockCardIds,
} from './autoMockSettings'

describe('自动模拟白名单设置', () => {
  const groupCardIds = [CARD_IDS.lieYanTuXi, CARD_IDS.lieHuoLiaoYuan]

  it('未启用时只使用模拟范围内的天工', () => {
    expect(
      mergeAutoMockCardIds(groupCardIds, false, [CARD_IDS.shenMuTou]),
    ).toEqual(groupCardIds)
  })

  it('启用时合并白名单并去除重复卡片', () => {
    expect(
      mergeAutoMockCardIds(groupCardIds, true, [
        CARD_IDS.lieYanTuXi,
        CARD_IDS.shenMuTou,
      ]),
    ).toEqual([...groupCardIds, CARD_IDS.shenMuTou])
  })

  it('标记七张推荐的跨系周期天工', () => {
    expect(AUTO_MOCK_RECOMMENDED_WHITELIST).toEqual([
      CARD_IDS.lieYanTuXi,
      CARD_IDS.hanChaoBingYong,
      CARD_IDS.hanBingFengBao,
      CARD_IDS.shenMuTou,
      CARD_IDS.lieDiBeng,
      CARD_IDS.wuLeiZhu,
      CARD_IDS.jingLeiJi,
    ])
  })
})
