import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { handleProbability } from '../../../utils/probability'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { RongHuo } from '../../jianxinshi/RongHuo'
import { getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 60273
const TRIGGER_PROBABILITY = 0.3
const LING_YUN_VALUE = 500
const LEVEL5_COOLDOWN = 15

export class BaoYanRanKong extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.baoYanRanKong, '爆焰燃空', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._cooldown = new CooldownTime(LEVEL5_COOLDOWN, true)
  }

  tick() {
    if (this.level >= 5 && this._cooldown.settle()) {
      this.trigger(1, '爆焰燃空', '5级')
    }
    this._cooldown.tick()
  }

  onSkillDamage() {
    const count =
      this.level >= 3
        ? 1
        : handleProbability(
            TRIGGER_PROBABILITY,
            this.core.coreOptions.useRandom,
          )
    if (!count) return

    this.trigger(count, '爆焰燃空')
  }

  private trigger(count: number, ...keys: string[]) {
    const rongHuoMultiplier =
      getCard<RongHuo>(this.core, CARD_IDS.rongHuo)
        ?.fireCardDamageMultiplier ?? 1

    this.core.fire.add(
      this._damage * rongHuoMultiplier * count,
      count,
      ...keys,
    )

    if (this.level >= 3) {
      this.core.addLingYunValue(LING_YUN_VALUE * count)
    }
  }

  reset() {
    this._cooldown.reset()
  }
}
