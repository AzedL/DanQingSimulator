import type { Core } from '../../core/Core'
import { RefreshableBuff } from '../../utils/RefreshableBuff'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'

const BOOST = 0.15
const BOOST_DURATION = 15

export class HuanLing extends Card {
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.huanLing, '灵蕴唤灵', level)
  }

  protected init() {
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('唤灵', BOOST),
      onEnd: () => this.core.damage.removeBoost('唤灵'),
    })
  }

  // Note: 2级效果（+30%基础伤害）当前游戏实测仅对烈焰突袭-3级和裂地崩-3级持续伤害生效（Bug #5）。
  get dotDamageMultiplier() {
    return this.level >= 2 ? 1.3 : 1
  }

  get intervalMultiplier() {
    return this.level >= 3 ? 0.9 : 1
  }

  onSummon() {
    if (this.level >= 1) {
      this._damageBuff.refresh(BOOST_DURATION)
    }
  }

  reset() {
    this._damageBuff.reset()
  }
}
