import type { Core } from '../../core/Core'
import { CooldownTime } from '../../utils/CooldownTime'
import { StackedEffect } from '../../utils/StackedEffect'
import { Card, type SkillCard } from '../Card'
import { CARD_IDS } from '../cardIds'
import type { CuiHua } from '../jianxinshi/CuiHua'
import type { GongMing } from '../jianxinshi/GongMing'
import { deductBaseDamageDuringCast, getCard } from '../shared'
import type { BiTengFuLing } from './ly/BiTengFuLing'
import type { FuMuZhangFeng } from './ly/FuMuZhangFeng'
import type { MuYinQingLing } from './ly/MuYinQingLing'

const SHOCKWAVE_DAMAGE = 194322
const SPIRIT_BASE_DAMAGE = 7648
const SPIRIT_LING_YUN_VALUE = 50
const SPIRIT_COUNT = 2
const SPIRIT_FIRST_ATTACK_DELAY = 1
const SPIRIT_ATTACK_INTERVAL = 2.2
const CAST_DURATION = 2
const BASE_COOLDOWN = 120
const TOTAL_COOLDOWN = BASE_COOLDOWN + CAST_DURATION
const ACTIVATION_DOT_DAMAGE = 36608
const ACTIVATION_BLOOM_DAMAGE = 51532
const ACTIVATION_DURATION = 6

export class QingWuFuSheng extends Card implements SkillCard {
  readonly isSkill = true as const
  readonly baseCooldown = BASE_COOLDOWN
  declare private _cooldown: CooldownTime
  declare private _isFirstCast: boolean
  declare private _isCasting: boolean
  declare private _activation: StackedEffect
  declare private _bloom: StackedEffect

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.qingWuFuSheng, '青芜浮生', level)
  }

  protected init() {
    this._isFirstCast = true
    this._isCasting = false
    this._cooldown = new CooldownTime(TOTAL_COOLDOWN, true)
    this._activation = new StackedEffect(this.core.queue, {
      interval: 1,
      duration: ACTIVATION_DURATION,
      onTick: (layers) => {
        this.core.wood.add(
          ACTIVATION_DOT_DAMAGE * this.activationDamageMultiplier * layers,
          1,
          '苍木激化',
        )
      },
    })
    this._bloom = new StackedEffect(this.core.queue, {
      interval: 2,
      duration: ACTIVATION_DURATION,
      onTick: (layers) => {
        this.core.wood.add(
          ACTIVATION_BLOOM_DAMAGE *
            this.activationDamageMultiplier *
            layers,
          1,
          '苍木激化-绽放',
        )
        getCard<FuMuZhangFeng>(
          this.core,
          CARD_IDS.fuMuZhangFeng,
        )?.onBloom()
      },
    })
  }

  reduceCooldown(time: number) {
    if (this._isCasting) return
    this._cooldown.reduce(time)
  }

  onActivate() {
    this._activation.add()
    this._bloom.add()
    getCard<MuYinQingLing>(this.core, CARD_IDS.muYinQingLing)?.onActivation()
  }

  tick() {
    if (this._cooldown.settle()) this.cast()
    this._cooldown.tick()
  }

  private get activationDamageMultiplier() {
    const plagueMultiplier =
      getCard<FuMuZhangFeng>(this.core, CARD_IDS.fuMuZhangFeng)
        ?.activationDamageMultiplier ?? 1
    const cuiHuaMultiplier =
      getCard<CuiHua>(this.core, CARD_IDS.cuiHua)
        ?.activationDamageMultiplier ?? 1
    return plagueMultiplier * cuiHuaMultiplier
  }

  private cast() {
    const insightMultiplier = this.core.damage.consumeInsightMultiplier()

    if (this._isFirstCast) {
      this._isFirstCast = false
      this._cooldown.tick(CAST_DURATION)
      this.completeCast(insightMultiplier)
      return
    }

    this._isCasting = true
    deductBaseDamageDuringCast(this.core, CAST_DURATION)
    this.core.queue.enqueue(() => {
      this._isCasting = false
      this.completeCast(insightMultiplier)
    }, CAST_DURATION)
  }

  private completeCast(insightMultiplier: number) {
    this.core.wood.add(
      SHOCKWAVE_DAMAGE * this.core.skillEfficiency * insightMultiplier,
      1,
      '青芜浮生',
    )
    getCard<GongMing>(this.core, CARD_IDS.gongMing)?.onSkillFirstDamage()
    getCard<BiTengFuLing>(
      this.core,
      CARD_IDS.biTengFuLing,
    )?.onSkillShockwave()
    getCard<FuMuZhangFeng>(
      this.core,
      CARD_IDS.fuMuZhangFeng,
    )?.onSkillShockwave()

    this.summonSpirits()
  }

  summonSpirits(count = SPIRIT_COUNT) {
    const spiritCard = getCard<MuYinQingLing>(
      this.core,
      CARD_IDS.muYinQingLing,
    )
    const damage =
      SPIRIT_BASE_DAMAGE * (spiritCard?.damageMultiplier ?? 1)
    const attacksPerSpirit = spiritCard?.attacksPerSpirit ?? 5

    for (let attack = 0; attack < attacksPerSpirit; attack++) {
      this.core.queue.enqueue(() => {
        for (let spirit = 0; spirit < count; spirit++) {
          this.core.wood.add(damage, 1, '木引青灵')
          this.core.addLingYunValue(SPIRIT_LING_YUN_VALUE)
          spiritCard?.onSpiritAttack()
        }
      }, SPIRIT_FIRST_ATTACK_DELAY + attack * SPIRIT_ATTACK_INTERVAL)
    }
  }

  reset() {
    this._isFirstCast = true
    this._isCasting = false
    this._cooldown.reset()
    this._activation.reset()
    this._bloom.reset()
  }
}
