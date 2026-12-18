import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { HuanLing } from '../../jianxinshi/HuanLing'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 136288
const ECHO_DAMAGE = 10024
const ECHO_DURATION = 15
const IMPACT_DELAY = 3
const LING_YUN_VALUE = 2000

export class LieDiBeng extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime | undefined

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.lieDiBeng, '裂地崩', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._cooldown = undefined
  }

  tick() {
    if (!this._cooldown) {
      const baseCooldown = this.level >= 5 ? 30 : 60
      const intervalMultiplier =
        getCard<HuanLing>(this.core, CARD_IDS.huanLing)?.intervalMultiplier ?? 1
      this._cooldown = new CooldownTime(
        baseCooldown * intervalMultiplier,
        true,
      )
    }

    if (this._cooldown.settle()) this.summon()
    this._cooldown.tick()
  }

  private summon() {
    const huanLing = getCard<HuanLing>(this.core, CARD_IDS.huanLing)
    huanLing?.onSummon()

    this.core.queue.enqueue(() => {
      this.core.wood.add(this._damage, 1, '裂地崩')

      if (this.level >= 5) {
        this.core.addLingYunValue(LING_YUN_VALUE)
      }

      if (this.level >= 3) {
        const dotMultiplier = huanLing?.dotDamageMultiplier ?? 1
        enqueueRepeated(this.core, ECHO_DURATION, 1, () => {
          this.core.wood.add(
            ECHO_DAMAGE * dotMultiplier,
            1,
            '裂地崩',
            '3级',
          )
        })
      }
    }, IMPACT_DELAY)
  }

  reset() {
    this._cooldown = undefined
  }
}
