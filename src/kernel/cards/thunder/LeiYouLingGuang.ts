import type { Core } from '../../core/Core'
import { CooldownTime } from '../../utils/CooldownTime'
import { RefreshablePeriodicEffect } from '../../utils/RefreshablePeriodicEffect'
import { Card, type SkillCard } from '../Card'
import { CARD_IDS } from '../cardIds'
import type { CuiHua } from '../jianxinshi/CuiHua'
import type { GongMing } from '../jianxinshi/GongMing'
import type { LeiJue } from '../jianxinshi/LeiJue'
import { deductBaseDamageDuringCast, getCard } from '../shared'
import type { JingLeiJi } from './ly/JingLeiJi'
import type { JiuXiaoLeiDong } from './ly/JiuXiaoLeiDong'
import type { LeiBaoYunYong } from './ly/LeiBaoYunYong'
import type { LeiTingZhenJi } from './ly/LeiTingZhenJi'

const SHOCK_DAMAGE = 216000
// Note: 连锁闪电实测仅造成面板 64800 的 55%（35640），为当前游戏内 Bug（Bug #3）。
const CHAIN_LIGHTNING_DAMAGE = 64800 * 0.55
const CHAIN_LIGHTNING_COUNT = 5
const CHAIN_LIGHTNING_INTERVAL = 2
const CHAIN_LIGHTNING_LING_YUN_VALUE = 1500
const CAST_DURATION = 1.3
const CAST_DELAY = 1
const BASE_COOLDOWN = 60
const TOTAL_COOLDOWN = BASE_COOLDOWN + CAST_DELAY
const ACTIVATION_DIRECT_DAMAGE = 128073
const ACTIVATION_DOT_DAMAGE = 7274
const ACTIVATION_DOT_DURATION = 30

export class LeiYouLingGuang extends Card implements SkillCard {
  readonly isSkill = true as const
  readonly baseCooldown = BASE_COOLDOWN
  declare private _cooldown: CooldownTime
  declare private _isFirstCast: boolean
  declare private _isCasting: boolean
  declare private _activationDot: RefreshablePeriodicEffect

  constructor(core: Core, level: number) {
    super(core, 'active', CARD_IDS.leiYouLingGuang, '雷佑灵光', level)
  }

  protected init() {
    this._isFirstCast = true
    this._isCasting = false
    this._cooldown = new CooldownTime(TOTAL_COOLDOWN, true)
    this._activationDot = new RefreshablePeriodicEffect(this.core.queue, {
      onTick: () => {
        this.core.thunder.add(
          ACTIVATION_DOT_DAMAGE * this.activationDamageMultiplier,
          1,
          '神雷激化',
          '持续',
        )
      },
    })
  }

  reduceCooldown(time: number) {
    if (this._isCasting) return
    this._cooldown.reduce(time)
  }

  onActivate() {
    getCard<LeiJue>(this.core, CARD_IDS.leiJue)?.onThunderActivation()

    this.core.thunder.add(
      ACTIVATION_DIRECT_DAMAGE * this.activationDamageMultiplier,
      1,
      '神雷激化',
    )
    this._activationDot.refresh(1, ACTIVATION_DOT_DURATION)

    getCard<JiuXiaoLeiDong>(
      this.core,
      CARD_IDS.jiuXiaoLeiDong,
    )?.onActivation()
    getCard<LeiTingZhenJi>(
      this.core,
      CARD_IDS.leiTingZhenJi,
    )?.onActivation()
  }

  tick() {
    if (this._cooldown.settle()) this.cast()
    this._cooldown.tick()
  }

  private get activationDamageMultiplier() {
    return (
      getCard<CuiHua>(this.core, CARD_IDS.cuiHua)
        ?.activationDamageMultiplier ?? 1
    )
  }

  private cast() {
    const insightMultiplier = this.core.damage.consumeInsightMultiplier()

    if (this._isFirstCast) {
      this._isFirstCast = false
      this._cooldown.tick(CAST_DELAY)
      this.settleSkillEffect(insightMultiplier)
      return
    }

    this._isCasting = true
    deductBaseDamageDuringCast(this.core, CAST_DURATION)
    this.core.queue.enqueue(() => {
      this._isCasting = false
      this.settleSkillEffect(insightMultiplier)
    }, CAST_DELAY)
  }

  private settleSkillEffect(insightMultiplier: number) {
    this.core.thunder.add(
      SHOCK_DAMAGE * this.core.skillEfficiency * insightMultiplier,
      1,
      '雷佑灵光',
    )
    getCard<GongMing>(this.core, CARD_IDS.gongMing)?.onSkillFirstDamage()
    getCard<LeiBaoYunYong>(
      this.core,
      CARD_IDS.leiBaoYunYong,
    )?.onSkillCast()

    for (let index = 1; index <= CHAIN_LIGHTNING_COUNT; index++) {
      this.core.queue.enqueue(() => {
        this.core.thunder.add(CHAIN_LIGHTNING_DAMAGE, 1, '连锁闪电')
        this.core.addLingYunValue(CHAIN_LIGHTNING_LING_YUN_VALUE)
        getCard<JingLeiJi>(
          this.core,
          CARD_IDS.jingLeiJi,
        )?.onChainLightning()
      }, index * CHAIN_LIGHTNING_INTERVAL)
    }
  }

  reset() {
    this._isFirstCast = true
    this._isCasting = false
    this._cooldown.reset()
    this._activationDot.reset()
  }
}
