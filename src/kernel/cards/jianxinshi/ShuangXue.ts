import type { Core } from '../../core/Core'
import { RefreshableBuff } from '../../utils/RefreshableBuff'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'
import { triggerMiniHanBingFengBao } from '../ice/ly/HanBingFengBao'

const ICE_BOOST = 0.12
const STORM_BOOST = 0.15
const STORM_BOOST_DURATION = 15

export class ShuangXue extends Card {
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.shuangXue, '玄冰霜雪', level)
  }

  protected init() {
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('霜雪', STORM_BOOST),
      onEnd: () => this.core.damage.removeBoost('霜雪'),
    })
    this.applyElementBoost()
  }

  onIceActivation() {
    if (this.level >= 1) {
      triggerMiniHanBingFengBao(this.core)
    }
  }

  onStormTrigger() {
    if (this.level >= 3) {
      this._damageBuff.refresh(STORM_BOOST_DURATION)
    }
  }

  reset() {
    this._damageBuff.reset()
    this.applyElementBoost()
  }

  private applyElementBoost() {
    if (this.level >= 2) {
      this.core.ice.addBoost(ICE_BOOST)
    }
  }
}
