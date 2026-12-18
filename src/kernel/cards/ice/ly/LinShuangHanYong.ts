import type { Core } from '../../../core/Core'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 72378
const FIRST_DELAY = 2
const SECOND_DELAY = 5
const FREEZE_LING_YUN_VALUE = 3000

export class LinShuangHanYong extends Card {
  declare private _damage: number

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.linShuangHanYong, '凛霜寒涌', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
  }

  onActivation() {
    // 固定 2s、5s 时间轴，不受重复激化导致冻结提前的影响
    this.core.queue.enqueue(() => {
      this.core.ice.add(this._damage, 1, '凛霜寒涌')
    }, FIRST_DELAY)

    if (this.level >= 5) {
      this.core.queue.enqueue(() => {
        this.core.ice.add(this._damage, 1, '凛霜寒涌')
      }, SECOND_DELAY)
    }
  }

  onFreeze() {
    if (this.level >= 3) {
      this.core.addLingYunValue(FREEZE_LING_YUN_VALUE)
    }
  }

  reset() {}
}
