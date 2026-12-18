import type { Core } from '../../../core/Core'
import { RefreshableBuff } from '../../../utils/RefreshableBuff'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { ZhanFang } from '../../jianxinshi/ZhanFang'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 107213
const DOT_DAMAGE = 32256
const DOT_DURATION = 15
const DOT_LING_YUN_VALUE = 400
const BOOST = 0.1
const BOOST_DURATION = 45

export class BiTengFuLing extends Card {
  declare private _damage: number
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.biTengFuLing, '碧藤缚灵', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('碧藤缚灵', BOOST),
      onEnd: () => this.core.damage.removeBoost('碧藤缚灵'),
    })
  }

  onSkillShockwave() {
    // 冲击波吃不到 3 级增伤，碧藤缚灵自身及后续 5 级持续伤害吃得到
    if (this.level >= 3) {
      this._damageBuff.refresh(BOOST_DURATION)
    }

    const zhanFangMultiplier =
      getCard<ZhanFang>(this.core, CARD_IDS.zhanFang)?.vineDamageMultiplier ??
      1
    this.core.wood.add(this._damage * zhanFangMultiplier, 1, '碧藤缚灵')

    if (this.level >= 5) {
      enqueueRepeated(this.core, DOT_DURATION, 1, () => {
        this.core.wood.add(DOT_DAMAGE, 1, '碧藤缚灵', '5级')
        this.core.addLingYunValue(DOT_LING_YUN_VALUE)
      })
    }
  }

  reset() {
    this._damageBuff.reset()
  }
}
