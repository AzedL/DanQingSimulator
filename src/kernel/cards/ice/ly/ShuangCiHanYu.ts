import type { Core } from '../../../core/Core'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 95955
const DAMAGE_DELAY = 1
const HIT_COUNT = 5

export class ShuangCiHanYu extends Card {
  declare private _damage: number

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.shuangCiHanYu, '霜刺寒雨', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
  }

  get activationDamageMultiplier() {
    return this.level >= 5 ? 1.5 : 1
  }

  onFreezeCatalysis() {
    if (this.level >= 3) {
      this.core.addCatalysis(1)
    }
  }

  onFreeze() {
    this.core.queue.enqueue(() => {
      this.core.ice.add(this._damage, HIT_COUNT, '霜刺寒雨')
    }, DAMAGE_DELAY)
  }

  reset() {}
}
