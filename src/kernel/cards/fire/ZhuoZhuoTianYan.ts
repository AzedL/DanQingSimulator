import type { Core } from '../../core/Core'
import { CooldownTime } from '../../utils/CooldownTime'
import { RefreshablePeriodicEffect } from '../../utils/RefreshablePeriodicEffect'
import { Card, type SkillCard } from '../Card'
import { CARD_IDS } from '../cardIds'
import type { CuiHua } from '../jianxinshi/CuiHua'
import type { GongMing } from '../jianxinshi/GongMing'
import type { RongHuo } from '../jianxinshi/RongHuo'
import { deductBaseDamageDuringCast, getCard } from '../shared'
import type { BaoYanRanKong } from './ly/BaoYanRanKong'
import type { ChiYanTianHuan } from './ly/ChiYanTianHuan'
import type { LieHuoLiaoYuan } from './ly/LieHuoLiaoYuan'
import type { ShenHuoBengFa } from './ly/ShenHuoBengFa'

const DAMAGES = [167252, 167252, 167252, 167252, 167252, 325214]
const LING_YUN_VALUES = [900, 900, 900, 900, 900, 1500]
const CAST_DURATION = 5
const BASE_COOLDOWN = 120
const ACTIVATION_DAMAGE = 93628
export const FIRE_ACTIVATION_INTERVAL = 2
export const FIRE_ACTIVATION_DURATION = 10

export class ZhuoZhuoTianYan extends Card implements SkillCard {
  readonly isSkill = true as const
  readonly baseCooldown = BASE_COOLDOWN
  declare private _cooldown: CooldownTime
  declare private _activation: RefreshablePeriodicEffect

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.zhuoZhuoTianYan, '灼灼天炎', level)
  }

  protected init() {
    this._cooldown = new CooldownTime(BASE_COOLDOWN, true)
    this._activation = new RefreshablePeriodicEffect(this.core.queue, {
      onTick: () => this.settleActivationDamage(),
    })
  }

  reduceCooldown(time: number) {
    this._cooldown.reduce(time)
  }

  onActivate() {
    const ring = getCard<ChiYanTianHuan>(
      this.core,
      CARD_IDS.chiYanTianHuan,
    )
    const interval = ring?.activationInterval ?? FIRE_ACTIVATION_INTERVAL
    const duration = ring?.activationDuration ?? FIRE_ACTIVATION_DURATION
    const times = duration / interval
    const coveredRemainingTicks = this._activation.refresh(interval, times)

    if (coveredRemainingTicks === 1) {
      this.settleActivationDamage()
    }

    getCard<ShenHuoBengFa>(
      this.core,
      CARD_IDS.shenHuoBengFa,
    )?.onActivation()
  }

  tick() {
    if (this._cooldown.settle()) this.cast()
    this._cooldown.tick()
  }

  private cast() {
    deductBaseDamageDuringCast(this.core, CAST_DURATION)
    const insightMultiplier = this.core.damage.consumeInsightMultiplier()
    getCard<LieHuoLiaoYuan>(
      this.core,
      CARD_IDS.lieHuoLiaoYuan,
    )?.onSkillStart()
    getCard<RongHuo>(this.core, CARD_IDS.rongHuo)?.onZhuoZhuoCast()

    this.settleDamage(0, insightMultiplier)

    for (let index = 1; index < DAMAGES.length; index++) {
      this.core.queue.enqueue(() => {
        this.settleDamage(index, insightMultiplier)
        if (index === DAMAGES.length - 1) {
          getCard<LieHuoLiaoYuan>(
            this.core,
            CARD_IDS.lieHuoLiaoYuan,
          )?.onSkillEnd()
        }
      }, index)
    }
  }

  private settleDamage(index: number, insightMultiplier: number) {
    const skillMultiplier =
      getCard<LieHuoLiaoYuan>(this.core, CARD_IDS.lieHuoLiaoYuan)
        ?.skillDamageMultiplier ?? 1

    this.core.fire.add(
      DAMAGES[index] *
        this.core.skillEfficiency *
        skillMultiplier *
        insightMultiplier,
      1,
      '灼灼天炎',
    )

    if (index === 0) {
      getCard<GongMing>(this.core, CARD_IDS.gongMing)?.onSkillFirstDamage()
    }

    this.core.addLingYunValue(LING_YUN_VALUES[index])
    getCard<BaoYanRanKong>(
      this.core,
      CARD_IDS.baoYanRanKong,
    )?.onSkillDamage()
  }

  private settleActivationDamage() {
    getCard<ChiYanTianHuan>(
      this.core,
      CARD_IDS.chiYanTianHuan,
    )?.onActivationDamage()

    const shenHuoMultiplier =
      getCard<ShenHuoBengFa>(this.core, CARD_IDS.shenHuoBengFa)
        ?.activationDamageMultiplier ?? 1
    const cuiHuaMultiplier =
      getCard<CuiHua>(this.core, CARD_IDS.cuiHua)
        ?.activationDamageMultiplier ?? 1

    this.core.fire.add(
      ACTIVATION_DAMAGE * shenHuoMultiplier * cuiHuaMultiplier,
      1,
      '天火激化',
    )
  }

  reset() {
    this._cooldown.reset()
    this._activation.reset()
  }
}
