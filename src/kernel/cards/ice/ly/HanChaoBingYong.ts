import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 71930
const COOLDOWN = 20

export class HanChaoBingYong extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.hanChaoBingYong, '寒潮冰涌', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._cooldown = new CooldownTime(COOLDOWN, true)
  }

  get skillDamageMultiplier() {
    return this.level >= 3 ? 1.3 : 1
  }

  tick() {
    if (this._cooldown.settle()) this.trigger()
    this._cooldown.tick()
  }

  onSkillDamageGroup() {
    if (this.level >= 5) this.trigger()
  }

  private trigger() {
    this.core.ice.add(this._damage, 1, '寒潮冰涌')
    if (this.level >= 5) {
      this.core.addLingYunValue(2000)
    } else if (this.level >= 3) {
      this.core.addLingYunValue(1000)
    }
  }

  reset() {
    this._cooldown.reset()
  }
}
