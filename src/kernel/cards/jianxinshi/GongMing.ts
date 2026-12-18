import type { Core } from '../../core/Core'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'
import { enqueueRepeated } from '../shared'

const RESONANCE_DAMAGE = 13347
const RESONANCE_DURATION = 30
const ELEMENT_BOOST = 0.06
const COOLDOWN_REDUCTION_RATIO = 0.05
const COOLDOWN_REDUCTION_ICD = 5

export class GongMing extends Card {
  declare private _reductionReady: boolean
  declare private _resonanceActive: boolean

  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.gongMing, '灵蕴共鸣', level)
  }

  protected init() {
    this._reductionReady = true
    this._resonanceActive = false
    this.applyElementBoost()
  }

  onSkillFirstDamage() {
    if (this.level < 1 || this._resonanceActive) return

    this._resonanceActive = true
    // 0s首跳 + 1~30s共31跳，不吃元素增强、不吃洞察、吃全局灵蕴增伤，后续段不刷新不叠加
    this.core.damage.addGlobal(RESONANCE_DAMAGE, 1, '灵蕴共鸣')
    enqueueRepeated(this.core, RESONANCE_DURATION, 1, () => {
      this.core.damage.addGlobal(RESONANCE_DAMAGE, 1, '灵蕴共鸣')
    })
    this.core.queue.enqueue(() => {
      this._resonanceActive = false
    }, RESONANCE_DURATION)
  }

  onActivation() {
    if (this.level < 3 || !this._reductionReady) return

    const skill = this.core.activeSkill
    if (!skill) return

    this._reductionReady = false
    skill.reduceCooldown(skill.baseCooldown * COOLDOWN_REDUCTION_RATIO)
    this.core.queue.enqueue(() => {
      this._reductionReady = true
    }, COOLDOWN_REDUCTION_ICD)
  }

  reset() {
    this._reductionReady = true
    this._resonanceActive = false
    this.applyElementBoost()
  }

  private applyElementBoost() {
    if (this.level < 2) return
    this.core.fire.addBoost(ELEMENT_BOOST)
    this.core.ice.addBoost(ELEMENT_BOOST)
    this.core.wood.addBoost(ELEMENT_BOOST)
    this.core.thunder.addBoost(ELEMENT_BOOST)
  }
}
