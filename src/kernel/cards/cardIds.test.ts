import { describe, expect, it } from 'vitest'
import { CARD_IDS } from './cardIds'

describe('CARD_IDS', () => {
  it('集中定义 v3 全部 4 技能、20 机巧石和 8 匠心石标识', () => {
    const values = Object.values(CARD_IDS)
    expect(values).toHaveLength(32)
    expect(new Set(values).size).toBe(32)
    expect(values.filter((id) => id.startsWith('ly-'))).toHaveLength(24)
    expect(values.filter((id) => id.startsWith('jx-'))).toHaveLength(8)
  })
})
