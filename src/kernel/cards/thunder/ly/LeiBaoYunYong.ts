import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import type { LeiJue } from '../../jianxinshi/LeiJue'
import { enqueueRepeated, getCard } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 9098
const BASE_COOLDOWN = 40
const CLOUD_DURATION = 10
const TICKS_LEVEL1 = 10
const TICKS_LEVEL3 = 16
const LING_YUN_VALUE_PER_TICK = 200

export class LeiBaoYunYong extends Card {
  declare private _damage: number
  declare private _ticks: number
  declare private _cooldown: CooldownTime | undefined

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.leiBaoYunYong, '雷暴云涌', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    this._ticks = this.level >= 3 ? TICKS_LEVEL3 : TICKS_LEVEL1
    this._cooldown = undefined
  }

  tick() {
    if (!this._cooldown) {
      const intervalMultiplier =
        getCard<LeiJue>(this.core, CARD_IDS.leiJue)
          ?.periodicIntervalMultiplier ?? 1
      this._cooldown = new CooldownTime(
        BASE_COOLDOWN * intervalMultiplier,
        true,
      )
    }

    if (this._cooldown.settle()) this.spawnCloud('雷暴云')
    this._cooldown.tick()
  }

  onSkillCast() {
    if (this.level >= 5) {
      this.spawnCloud('雷暴云', '5级')
    }
  }

  private spawnCloud(...keys: string[]) {
    const interval = CLOUD_DURATION / this._ticks
    enqueueRepeated(this.core, this._ticks, interval, () => {
      this.core.thunder.add(this._damage, 1, ...keys)
      if (this.level >= 5) {
        this.core.addLingYunValue(LING_YUN_VALUE_PER_TICK)
      }
    })
  }

  reset() {
    this._cooldown = undefined
  }
}
