import type { Core } from '../../../core/Core'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import { getCard } from '../../shared'
import type { QingWuFuSheng } from '../QingWuFuSheng'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const ATTACKS_10S = 5
const ATTACKS_20S = 9
const SKILL_CD_REDUCTION = 1

export class MuYinQingLing extends Card {
  declare private _damageMultiplier: number

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.muYinQingLing, '木引青灵', level)
  }

  protected init() {
    this._damageMultiplier = MULTIPLIER[this.level]
  }

  get damageMultiplier() {
    return this._damageMultiplier
  }

  get attacksPerSpirit() {
    return this.level >= 5 ? ATTACKS_20S : ATTACKS_10S
  }

  // Note: 苍木激化触发召唤木引青灵当前存在 Bug（Bug #2）无法召唤，本卡仅强化青芜浮生召唤的木引青灵。
  onSpiritAttack() {
    if (this.level < 3) return
    getCard<QingWuFuSheng>(
      this.core,
      CARD_IDS.qingWuFuSheng,
    )?.reduceCooldown(SKILL_CD_REDUCTION)
  }

  reset() {}
}
