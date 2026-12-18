import type { Core } from '../../../core/Core'
import { RefreshablePeriodicEffect } from '../../../utils/RefreshablePeriodicEffect'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 3520
const EXPLOSION_DAMAGE = 81918
const EXPLOSION_LING_YUN_VALUE = 200
const DURATION = 30

export class LeiTingZhenJi extends Card {
  declare private _damage: number
  declare private _interval: number
  declare private _totalTicks: number
  declare private _activation: RefreshablePeriodicEffect

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.leiTingZhenJi, '雷霆震击', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._interval = this.level >= 3 ? 0.5 : 1
    this._totalTicks = DURATION / this._interval
    this._activation = new RefreshablePeriodicEffect(this.core.queue, {
      onTick: () => this.settleDamage(),
      onEnd: () => this.explode(),
    })
  }

  onActivation() {
    const coveredRemainingTicks = this._activation.refresh(
      this._interval,
      this._totalTicks,
    )
    if (coveredRemainingTicks !== undefined) this.explode()
  }

  private settleDamage() {
    this.core.thunder.add(this._damage, 1, '雷霆震击')
  }

  private explode() {
    if (this.level < 5) return

    this.core.thunder.add(EXPLOSION_DAMAGE, 1, '雷霆震击', '5级')
    this.core.addLingYunValue(EXPLOSION_LING_YUN_VALUE)
  }

  reset() {
    this._activation.reset()
  }
}
