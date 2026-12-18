import type { Core } from '../../core/Core'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'
import { getCard } from '../shared'
import type { QingWuFuSheng } from '../wood/QingWuFuSheng'

const WOOD_BOOST = 0.1
const BLOOM_DAMAGE = 28777
const SKILL_CD_REDUCTION = 0.5

export class ZhanFang extends Card {
  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.zhanFang, '苍木绽放', level)
  }

  protected init() {
    this.applyElementBoost()
  }

  get vineDamageMultiplier() {
    return this.level >= 1 ? 1.3 : 1
  }

  onPlagueTrigger() {
    if (this.level < 3) return

    this.core.wood.add(BLOOM_DAMAGE, 1, '苍木·绽放')
    getCard<QingWuFuSheng>(
      this.core,
      CARD_IDS.qingWuFuSheng,
    )?.reduceCooldown(SKILL_CD_REDUCTION)
  }

  reset() {
    this.applyElementBoost()
  }

  private applyElementBoost() {
    if (this.level >= 2) {
      this.core.wood.addBoost(WOOD_BOOST)
    }
  }
}
