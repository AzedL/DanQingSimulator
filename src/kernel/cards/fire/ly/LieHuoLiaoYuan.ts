import type { Core } from '../../../core/Core'
import { RefreshableBuff } from '../../../utils/RefreshableBuff'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { RongHuo } from '../../jianxinshi/RongHuo'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 31752
const DURATION = 8
const BOOST = 0.3
const BOOST_DURATION = 15

export class LieHuoLiaoYuan extends Card {
  declare private _damage: number
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.lieHuoLiaoYuan, '烈火燎原', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('烈火燎原', BOOST),
      onEnd: () => this.core.damage.removeBoost('烈火燎原'),
    })
  }

  get skillDamageMultiplier() {
    return this.level >= 3 ? 1.2 : 1
  }

  onSkillStart() {
    if (this.level >= 5) {
      this._damageBuff.refresh(BOOST_DURATION)
    }
  }

  onSkillEnd() {
    enqueueRepeated(this.core, DURATION, 1, () => {
      const rongHuoMultiplier =
        getCard<RongHuo>(this.core, CARD_IDS.rongHuo)
          ?.fireCardDamageMultiplier ?? 1
      this.core.fire.add(this._damage * rongHuoMultiplier, 1, '烈火燎原')
    })
  }

  reset() {
    this._damageBuff.reset()
  }
}
