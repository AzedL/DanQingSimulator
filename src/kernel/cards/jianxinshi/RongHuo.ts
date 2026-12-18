import type { Core } from '../../core/Core'
import { handleProbability } from '../../utils/probability'
import { RefreshableBuff } from '../../utils/RefreshableBuff'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'

const FIRE_BOOST = 0.12
const MOLTEN_DAMAGE = 38536
const MOLTEN_DURATION = 60
const MOLTEN_PROBABILITY = 0.5

export class RongHuo extends Card {
  declare private _moltenActive: boolean
  declare private _moltenBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.rongHuo, '天火熔火', level)
  }

  protected init() {
    this._moltenActive = false
    this._moltenBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => {
        this._moltenActive = true
      },
      onEnd: () => {
        this._moltenActive = false
      },
    })
    this.applyElementBoost()
  }

  get fireCardDamageMultiplier() {
    return this.level >= 1 ? 1.4 : 1
  }

  onZhuoZhuoCast() {
    if (this.level >= 3) {
      this._moltenBuff.refresh(MOLTEN_DURATION)
    }
  }

  onFireDamage(count: number) {
    if (this.level < 3 || !this._moltenActive || count <= 0) return

    const triggers = handleProbability(
      MOLTEN_PROBABILITY,
      this.core.coreOptions.useRandom,
      count,
    )
    if (!triggers) return

    this.core.fire.addWithoutMolten(
      MOLTEN_DAMAGE * triggers,
      triggers,
      '熔火迸发',
    )
  }

  reset() {
    this._moltenActive = false
    this._moltenBuff.reset()
    this.applyElementBoost()
  }

  private applyElementBoost() {
    if (this.level >= 2) {
      this.core.fire.addBoost(FIRE_BOOST)
    }
  }
}
