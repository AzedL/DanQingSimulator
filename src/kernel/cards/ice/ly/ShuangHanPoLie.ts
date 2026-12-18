import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { HuanLing } from '../../jianxinshi/HuanLing'
import { getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 127420
const BASE_COOLDOWN = 40
const COOLDOWN_REDUCTION_PER_HIT = 5
const STORM_TICKS = 4
const HITS_PER_STORM_TICK = 5

export class ShuangHanPoLie extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime | undefined

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.shuangHanPoLie, '霜寒破裂', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._cooldown = undefined
  }

  tick() {
    const cooldown = this.ensureCooldown()
    if (cooldown.settle()) this.summon()
    cooldown.tick()
  }

  onSkillCast() {
    if (this.level >= 5) {
      this.summon()
    }
  }

  onSkillHit(hitCount: number) {
    if (this.level < 3) return

    const cooldown = this.ensureCooldown()
    for (let index = 0; index < hitCount; index++) {
      cooldown.reduce(COOLDOWN_REDUCTION_PER_HIT)
      if (cooldown.settle()) {
        this.summon()
      }
    }
  }

  private ensureCooldown() {
    if (!this._cooldown) {
      const intervalMultiplier =
        getCard<HuanLing>(this.core, CARD_IDS.huanLing)?.intervalMultiplier ?? 1
      this._cooldown = new CooldownTime(
        BASE_COOLDOWN * intervalMultiplier,
        true,
      )
    }
    return this._cooldown
  }

  private summon() {
    getCard<HuanLing>(this.core, CARD_IDS.huanLing)?.onSummon()

    // 复用原齐昊行为：1 / 1.5 / 2 / 2.5 秒结算 4 次，每次 1/4 面板并记 5 次命中
    for (let index = 0; index < STORM_TICKS; index++) {
      this.core.queue.enqueue(() => {
        this.core.ice.add(
          this._damage / STORM_TICKS,
          HITS_PER_STORM_TICK,
          '玄冰风暴',
        )
      }, 1 + index * 0.5)
    }
  }

  reset() {
    this._cooldown = undefined
  }
}
