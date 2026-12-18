import type { Core } from '../../core/Core'
import { CooldownTime } from '../../utils/CooldownTime'
import { RefreshableBuff } from '../../utils/RefreshableBuff'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'

const INTERVAL = 15
const INSIGHT_LAYERS = 3
const BOOST = 0.12
const BOOST_DURATION = 60

export class DongCha extends Card {
  declare private _cooldown: CooldownTime
  declare private _damageBuff: RefreshableBuff

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.dongCha, '灵蕴洞察', level)
  }

  protected init() {
    this._cooldown = new CooldownTime(INTERVAL)
    this._damageBuff = new RefreshableBuff(this.core.queue, {
      onStart: () => this.core.damage.setBoost('洞察', BOOST),
      onEnd: () => this.core.damage.removeBoost('洞察'),
    })
  }

  // Note: 3级效果（每层洞察增伤提升至6%）当前游戏实测失效（Bug #4），暂保持3%/层。
  tick() {
    if (this.level >= 1 && this._cooldown.settle()) {
      this.core.damage.addInsight(INSIGHT_LAYERS)
    }
    this._cooldown.tick()
  }

  onInsightConsumed() {
    if (this.level >= 2) {
      this._damageBuff.refresh(BOOST_DURATION)
    }
  }

  reset() {
    this._cooldown.reset()
    this._damageBuff.reset()
  }
}
