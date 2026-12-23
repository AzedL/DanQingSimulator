import { CARD_IDS } from '../cards/cardIds'
import type { DongCha } from '../cards/jianxinshi/DongCha'
import { getCard } from '../cards/shared'
import { join } from '../utils/key'
import { fluctuate } from '../utils/probability'
import type { Core } from './Core'

export const INSIGHT_DAMAGE_BOOST_PER_LAYER = 0.03
export const DEFAULT_DAMAGE_MULTIPLIER = 1

export interface DamageOutput {
  damageMap: Record<string, number>
  countMap: Record<string, number>
  damageMapList: Record<string, number>[]
  countMapList: Record<string, number>[]
  tickCount: number
  totalDamage: number
}

export class Damage {
  private readonly _core: Core
  private _damageMap: Record<string, number> = {}
  private _countMap: Record<string, number> = {}
  private _damageMapList: Record<string, number>[] = []
  private _countMapList: Record<string, number>[] = []
  private _tickCount = 0
  private _totalDamage = 0
  private _boosts = new Map<string, number>()
  private _insightLayers = 0

  constructor(core: Core) {
    this._core = core
  }

  add(damage: number, count: number, ...keys: string[]) {
    const key = join(...keys)
    const value = fluctuate(damage)

    this._damageMap[key] = (this._damageMap[key] ?? 0) + value
    this._countMap[key] = (this._countMap[key] ?? 0) + count
    this._totalDamage += value
  }

  // Applies global LingYun damage boosts without elemental enhancement (e.g. 灵蕴共鸣).
  addGlobal(damage: number, count: number, ...keys: string[]) {
    this.add(damage * this.boostMultiplier, count, ...keys)
  }

  deductBaseDamage(multiplier = 1) {
    const damage = this._core.coreOptions.sustainedDps * multiplier
    if (damage === 0) return
    this.add(-damage, 1, '本体伤害扣减')
  }

  setBoost(source: string, boost: number) {
    this._boosts.set(source, boost)
  }

  removeBoost(source: string) {
    this._boosts.delete(source)
  }

  get boostMultiplier() {
    let multiplier = DEFAULT_DAMAGE_MULTIPLIER
    for (const boost of this._boosts.values()) {
      multiplier *= 1 + boost
    }
    return multiplier
  }

  get boost() {
    return this.boostMultiplier - 1
  }

  get insightLayers() {
    return this._insightLayers
  }

  addInsight(layers: number) {
    if (layers <= 0) return
    this._insightLayers += layers
  }

  consumeInsightMultiplier() {
    const layers = this._insightLayers
    this._insightLayers = 0

    const dongCha = getCard<DongCha>(this._core, CARD_IDS.dongCha)
    if (layers > 0) {
      dongCha?.onInsightConsumed()
    }

    const boostPerLayer =
      dongCha?.insightBoostPerLayer ?? INSIGHT_DAMAGE_BOOST_PER_LAYER

    return DEFAULT_DAMAGE_MULTIPLIER + layers * boostPerLayer
  }

  commitTick() {
    this._tickCount++

    if (this._core.coreOptions.useLightMode) return

    const total = Object.values(this._damageMap).reduce(
      (result, value) => result + value,
      0,
    )
    const count = Object.values(this._countMap).reduce(
      (result, value) => result + value,
      0,
    )

    this._damageMapList.push({ ...this._damageMap, total })
    this._countMapList.push({ ...this._countMap, total: count })
  }

  output(): DamageOutput {
    return {
      damageMap: this._damageMap,
      countMap: this._countMap,
      damageMapList: this._damageMapList,
      countMapList: this._countMapList,
      tickCount: this._tickCount,
      totalDamage: this._totalDamage,
    }
  }

  reset() {
    this._damageMap = {}
    this._countMap = {}
    this._damageMapList = []
    this._countMapList = []
    this._tickCount = 0
    this._totalDamage = 0
    this._boosts.clear()
    this._insightLayers = 0
  }
}
