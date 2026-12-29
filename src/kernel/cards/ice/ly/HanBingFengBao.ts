import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { handleProbability } from '../../../utils/probability'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { ShuangXue } from '../../jianxinshi/ShuangXue'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 15370
const SHATTER_DAMAGE = 54509
const SHATTER_PROBABILITY = 0.5
const COOLDOWN = 40
const LING_YUN_VALUE_PER_TICK = 300
const MINI_STORM_DURATION = 3
const MINI_STORM_DAMAGE_SCALE = 0.3

export function triggerMiniHanBingFengBao(core: Core) {
  const stormCard = getCard<HanBingFengBao>(core, CARD_IDS.hanBingFengBao)
  const level = stormCard?.level ?? 1
  const damage = BASE_DAMAGE * MULTIPLIER[level] * MINI_STORM_DAMAGE_SCALE

  getCard<ShuangXue>(core, CARD_IDS.shuangXue)?.onStormTrigger()

  const settleMiniTick = () => {
    core.ice.add(damage, 1, '寒冰风暴')

    if (level >= 5) {
      const shatterCount = handleProbability(
        SHATTER_PROBABILITY,
        core.coreOptions.useRandom,
      )
      if (shatterCount) {
        core.ice.add(
          SHATTER_DAMAGE * shatterCount,
          shatterCount,
          '寒冰风暴',
          '5级',
        )
      }
    }
  }

  // 第 0 秒首跳，之后每秒 1 跳，持续 3 秒共 4 跳（0/1/2/3 秒），不累积灵蕴值
  settleMiniTick()
  enqueueRepeated(core, MINI_STORM_DURATION, 1, settleMiniTick)
}

export class HanBingFengBao extends Card {
  declare private _damage: number
  declare private _duration: number
  declare private _cooldown: CooldownTime

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.hanBingFengBao, '寒冰风暴', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._duration = this.level >= 3 ? 10 : 6
    this._cooldown = new CooldownTime(COOLDOWN, true)
  }

  tick() {
    if (this._cooldown.settle()) this.trigger()
    this._cooldown.tick()
  }

  private trigger() {
    getCard<ShuangXue>(this.core, CARD_IDS.shuangXue)?.onStormTrigger()

    // 第 0 秒首跳，之后每秒 1 跳：1-2 级共 7 跳，3 级起共 11 跳
    this.settleTick()
    enqueueRepeated(this.core, this._duration, 1, () => {
      this.settleTick()
    })
  }

  private settleTick() {
    this.core.ice.add(this._damage, 1, '寒冰风暴')

    if (this.level >= 5) {
      this.core.addLingYunValue(LING_YUN_VALUE_PER_TICK)
      const shatterCount = handleProbability(
        SHATTER_PROBABILITY,
        this.core.coreOptions.useRandom,
      )
      if (shatterCount) {
        this.core.ice.add(
          SHATTER_DAMAGE * shatterCount,
          shatterCount,
          '寒冰风暴',
          '5级',
        )
      }
    }
  }

  reset() {
    this._cooldown.reset()
  }
}
