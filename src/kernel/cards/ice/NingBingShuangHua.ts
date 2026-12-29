import type { Core } from '../../core/Core'
import { CooldownTime } from '../../utils/CooldownTime'
import { Card, type SkillCard } from '../Card'
import { CARD_IDS } from '../cardIds'
import type { CuiHua } from '../jianxinshi/CuiHua'
import type { GongMing } from '../jianxinshi/GongMing'
import type { ShuangXue } from '../jianxinshi/ShuangXue'
import { deductBaseDamageDuringCast, getCard } from '../shared'
import type { HanChaoBingYong } from './ly/HanChaoBingYong'
import type { LinShuangHanYong } from './ly/LinShuangHanYong'
import type { ShuangCiHanYu } from './ly/ShuangCiHanYu'
import type { ShuangHanPoLie } from './ly/ShuangHanPoLie'

const DAMAGE_PER_HIT = 114286
const LING_YUN_VALUE_PER_HIT = 600
const CAST_DURATION = 4
const BASE_COOLDOWN = 90
const ACTIVATION_FIRST_DAMAGE = 109754
const ACTIVATION_FREEZE_DAMAGE = 135327
const FREEZE_DELAY = 2

interface FreezeSession {}

export class NingBingShuangHua extends Card implements SkillCard {
  readonly isSkill = true as const
  readonly baseCooldown = BASE_COOLDOWN
  declare private _cooldown: CooldownTime
  declare private _pendingFreeze: FreezeSession | undefined

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.ningBingShuangHua, '凝冰霜华', level)
  }

  protected init() {
    this._cooldown = new CooldownTime(BASE_COOLDOWN, true)
    this._pendingFreeze = undefined
  }

  reduceCooldown(time: number) {
    this._cooldown.reduce(time)
  }

  onActivate() {
    // 2秒内重复触发玄冰激化不吞激化，提前结算上一次尚未触发的冻结
    while (this._pendingFreeze) {
      this._pendingFreeze = undefined
      this.settleFreeze()
    }

    this.core.ice.add(
      ACTIVATION_FIRST_DAMAGE * this.activationDamageMultiplier,
      1,
      '玄冰激化',
    )
    getCard<ShuangXue>(this.core, CARD_IDS.shuangXue)?.onIceActivation()
    getCard<LinShuangHanYong>(
      this.core,
      CARD_IDS.linShuangHanYong,
    )?.onActivation()

    const session: FreezeSession = {}
    this._pendingFreeze = session
    this.core.queue.enqueue(() => {
      if (this._pendingFreeze !== session) return
      this._pendingFreeze = undefined
      this.settleFreeze()
    }, FREEZE_DELAY)
  }

  tick() {
    if (this._cooldown.settle()) this.cast()
    this._cooldown.tick()
  }

  private get activationDamageMultiplier() {
    const rainMultiplier =
      getCard<ShuangCiHanYu>(this.core, CARD_IDS.shuangCiHanYu)
        ?.activationDamageMultiplier ?? 1
    const cuiHuaMultiplier =
      getCard<CuiHua>(this.core, CARD_IDS.cuiHua)
        ?.activationDamageMultiplier ?? 1
    return rainMultiplier * cuiHuaMultiplier
  }

  private settleFreeze() {
    const rain = getCard<ShuangCiHanYu>(this.core, CARD_IDS.shuangCiHanYu)
    rain?.onFreezeCatalysis()

    this.core.ice.add(
      ACTIVATION_FREEZE_DAMAGE * this.activationDamageMultiplier,
      1,
      '玄冰激化·冻结',
    )

    getCard<LinShuangHanYong>(
      this.core,
      CARD_IDS.linShuangHanYong,
    )?.onFreeze()
    rain?.onFreeze()
  }

  private cast() {
    deductBaseDamageDuringCast(this.core, CAST_DURATION)
    const insightMultiplier = this.core.damage.consumeInsightMultiplier()
    const skillMultiplier =
      getCard<HanChaoBingYong>(this.core, CARD_IDS.hanChaoBingYong)
        ?.skillDamageMultiplier ?? 1
    const multiplier = skillMultiplier * insightMultiplier

    getCard<ShuangHanPoLie>(
      this.core,
      CARD_IDS.shuangHanPoLie,
    )?.onSkillCast()
    this.settleDamage(1, multiplier, true)

    for (let delay = 1; delay <= 3; delay++) {
      this.core.queue.enqueue(() => {
        this.settleDamage(2, multiplier, false)
      }, delay)
    }
  }

  private settleDamage(
    count: number,
    multiplier: number,
    isFirstGroup: boolean,
  ) {
    for (let index = 0; index < count; index++) {
      this.core.ice.add(
        DAMAGE_PER_HIT * this.core.skillEfficiency * multiplier,
        1,
        '凝冰霜华',
      )

      if (isFirstGroup && index === 0) {
        getCard<GongMing>(this.core, CARD_IDS.gongMing)?.onSkillFirstDamage()
      }

      this.core.addLingYunValue(LING_YUN_VALUE_PER_HIT)
      getCard<ShuangHanPoLie>(
        this.core,
        CARD_IDS.shuangHanPoLie,
      )?.onSkillHit(1)
    }

    getCard<HanChaoBingYong>(
      this.core,
      CARD_IDS.hanChaoBingYong,
    )?.onSkillDamageGroup()
  }

  reset() {
    this._cooldown.reset()
    this._pendingFreeze = undefined
  }
}
