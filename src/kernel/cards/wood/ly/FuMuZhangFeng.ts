import type { Core } from '../../../core/Core'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { ZhanFang } from '../../jianxinshi/ZhanFang'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 22036
const LING_YUN_VALUE = 500
const SKILL_TRIGGER_TIMES = 3
const SKILL_TRIGGER_INTERVAL = 2

export class FuMuZhangFeng extends Card {
  declare private _damage: number
  declare private _activationDamageMultiplier: number

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.fuMuZhangFeng, '腐木瘴风', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._activationDamageMultiplier = this.level >= 3 ? 1.2 : 1
  }

  get activationDamageMultiplier() {
    return this._activationDamageMultiplier
  }

  onBloom() {
    this.trigger()
  }

  onSkillShockwave() {
    if (this.level < 5) return

    enqueueRepeated(
      this.core,
      SKILL_TRIGGER_TIMES,
      SKILL_TRIGGER_INTERVAL,
      () => {
        this.trigger()
      },
    )
  }

  private trigger() {
    this.core.wood.add(
      this._damage * this._activationDamageMultiplier,
      1,
      '腐木瘴风',
    )

    if (this.level >= 3) {
      this.core.addLingYunValue(LING_YUN_VALUE)
    }

    getCard<ZhanFang>(this.core, CARD_IDS.zhanFang)?.onPlagueTrigger()
  }

  reset() {}
}
