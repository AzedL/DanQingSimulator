import type { Core } from '../../core/Core'
import { RefreshableBuff } from '../../utils/RefreshableBuff'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'

const THUNDER_BOOST = 0.1
const ACTIVATION_BOOST = 0.06
const ACTIVATION_BOOST_DURATION = 30

export class LeiJue extends Card {
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.leiJue, '神雷雷决', level)
  }

  protected init() {
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('雷决', ACTIVATION_BOOST),
      onEnd: () => this.core.damage.removeBoost('雷决'),
    })
    this.applyElementBoost()
  }

  get periodicIntervalMultiplier() {
    return this.level >= 3 ? 0.7 : 1
  }

  onThunderActivation() {
    if (this.level >= 1) {
      this._damageBuff.refresh(ACTIVATION_BOOST_DURATION)
    }
  }

  reset() {
    this._damageBuff.reset()
    this.applyElementBoost()
  }

  private applyElementBoost() {
    if (this.level >= 2) {
      this.core.thunder.addBoost(THUNDER_BOOST)
    }
  }
}
