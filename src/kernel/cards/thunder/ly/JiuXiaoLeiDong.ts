import type { Core } from '../../../core/Core'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import { enqueueRepeated } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 19652
const LING_YUN_VALUE_PER_STRIKE = 400

export class JiuXiaoLeiDong extends Card {
  declare private _damage: number
  declare private _strikes: number

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.jiuXiaoLeiDong, '九霄雷动', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._strikes = this.level >= 5 ? 4 : 2
  }

  onActivation() {
    if (this.level >= 3) {
      this.core.addCatalysis(1)
    }

    enqueueRepeated(this.core, this._strikes, 1, () => {
      this.core.thunder.add(this._damage, 1, '九霄雷动')
      if (this.level >= 3) {
        this.core.addLingYunValue(LING_YUN_VALUE_PER_STRIKE)
      }
    })
  }

  reset() {}
}
