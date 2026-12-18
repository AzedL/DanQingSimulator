import type { Core } from '../../../core/Core'
import { CooldownTime } from '../../../utils/CooldownTime'
import { Card } from '../../Card'
import { CARD_IDS } from '../../cardIds'
import { enqueueRepeated } from '../../shared'

const MULTIPLIER = [0, 1, 1.375, 1.75, 2.125, 2.5]
const BASE_DAMAGE = 48088
const COOLDOWN = 15
const OPENING_PULSE_COUNT = 3
const OPENING_PULSE_INTERVAL = 2
const LING_YUN_VALUE = 800
const EMPOWER_CYCLE = 3
const EMPOWER_DAMAGE_MULTIPLIER = 3

export class ShenMuTou extends Card {
  declare private _damage: number
  declare private _cooldown: CooldownTime
  declare private _pulseCount: number
  declare private _openingScheduled: boolean

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.shenMuTou, '神木骰', level)
  }

  protected init() {
    this._damage = BASE_DAMAGE * MULTIPLIER[this.level]
    // 同原折扇：首次在第 16 秒（0-indexed t=15）触发，之后每 15 秒 1 次
    this._cooldown = new CooldownTime(COOLDOWN)
    this._pulseCount = 0
    this._openingScheduled = false
  }

  tick() {
    if (this.level >= 3 && !this._openingScheduled) {
      this._openingScheduled = true
      enqueueRepeated(
        this.core,
        OPENING_PULSE_COUNT,
        OPENING_PULSE_INTERVAL,
        () => {
          this.triggerPulse()
        },
      )
    }

    if (this._cooldown.settle()) this.triggerPulse()
    this._cooldown.tick()
  }

  private triggerPulse() {
    this._pulseCount++
    const empowered =
      this.level >= 5 && this._pulseCount % EMPOWER_CYCLE === 0
    const multiplier = empowered ? EMPOWER_DAMAGE_MULTIPLIER : 1

    this.core.wood.add(this._damage * multiplier, 1, '脉冲')

    if (empowered) {
      this.core.addCatalysis(1)
    }

    if (this.level >= 3) {
      // Note: 5 级 3 倍灵蕴值当前实测未生效（Bug #1），仍按基础 800 × 催化（如 1 层为 880）累加。
      this.core.addLingYunValue(LING_YUN_VALUE)
    }
  }

  reset() {
    this._cooldown.reset()
    this._pulseCount = 0
    this._openingScheduled = false
  }
}
