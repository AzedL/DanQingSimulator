import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { RefreshableBuff } from '../../../utils/RefreshableBuff'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { LeiJue } from '../../jianxinshi/LeiJue'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 62848
const DOT_DAMAGE = 18454
const DOT_DURATION = 6
const DOT_LING_YUN_VALUE = 200
const BASE_COOLDOWN = 20
const BOOST = 0.03
// 实测 3 级增伤持续 15 秒（非公告 20 秒）
const BOOST_DURATION = 15

export class WuLeiZhu extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime | undefined
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.wuLeiZhu, '五雷珠', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._cooldown = undefined
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('五雷珠', BOOST),
      onEnd: () => this.core.damage.removeBoost('五雷珠'),
    })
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

    if (this._cooldown.settle()) this.trigger()
    this._cooldown.tick()
  }

  private trigger() {
    this.core.thunder.add(this._damage, 1, '五雷珠-爆炸')

    // 当次引爆伤害不吃本次挂上的 3% 增伤
    if (this.level >= 3) {
      this._damageBuff.refresh(BOOST_DURATION)
    }

    if (this.level >= 5) {
      enqueueRepeated(this.core, DOT_DURATION, 1, () => {
        this.core.thunder.add(DOT_DAMAGE, 1, '五雷珠')
        this.core.addLingYunValue(DOT_LING_YUN_VALUE)
      })
    }
  }

  reset() {
    this._cooldown = undefined
    this._damageBuff.reset()
  }
}
