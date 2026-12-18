import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { LeiJue } from '../../jianxinshi/LeiJue'
import { getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 4762
const BASE_COOLDOWN = 15
const LING_YUN_VALUE_PER_SHOT = 300

export class JingLeiJi extends Card {
  declare private _damage: number
  declare private _shots: number
  declare private _cooldown: CooldownTime | undefined

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.jingLeiJi, '惊雷戟', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._shots = this.level >= 3 ? 6 : 3
    this._cooldown = undefined
  }

  tick() {
    if (!this._cooldown) {
      const intervalMultiplier =
        getCard<LeiJue>(this.core, CARD_IDS.leiJue)
          ?.periodicIntervalMultiplier ?? 1
      this._cooldown = new CooldownTime(
        BASE_COOLDOWN * intervalMultiplier,
        false,
      )
    }

    if (this._cooldown.settle()) this.fireVolley()
    this._cooldown.tick()
  }

  onChainLightning() {
    if (this.level >= 5) {
      this.fireVolley()
    }
  }

  private fireVolley() {
    for (let index = 0; index < this._shots; index++) {
      this.core.thunder.add(this._damage, 1, '惊雷戟')
      if (this.level >= 3) {
        this.core.addLingYunValue(LING_YUN_VALUE_PER_SHOT)
      }
    }
  }

  reset() {
    this._cooldown = undefined
  }
}
