import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { HuanLing } from '../../jianxinshi/HuanLing'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 62640
const DOT_DAMAGE = 13762
const BASE_COOLDOWN = 30
const CHARGE_DELAY = 1
const DOT_TICKS = 10
const DOT_INTERVAL = 1
const LING_YUN_VALUE = 2000
const INSIGHT_LAYERS = 5

export class LieYanTuXi extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime | undefined

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.lieYanTuXi, '烈焰突袭', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._cooldown = undefined
  }

  tick() {
    if (!this._cooldown) {
      const intervalMultiplier =
        getCard<HuanLing>(this.core, CARD_IDS.huanLing)?.intervalMultiplier ?? 1
      this._cooldown = new CooldownTime(
        BASE_COOLDOWN * intervalMultiplier,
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
      this.core.fire.add(this._damage, 1, '烈焰突袭')

      if (this.level >= 5) {
        this.core.addLingYunValue(LING_YUN_VALUE)
        this.core.damage.addInsight(INSIGHT_LAYERS)
      }

      if (this.level >= 3) {
        const dotMultiplier = huanLing?.dotDamageMultiplier ?? 1
        enqueueRepeated(this.core, DOT_TICKS, DOT_INTERVAL, () => {
          this.core.fire.add(
            DOT_DAMAGE * dotMultiplier,
            1,
            '烈焰突袭',
            '3级',
          )
        })
      }
    }, CHARGE_DELAY)
  }

  reset() {
    this._cooldown = undefined
  }
}
