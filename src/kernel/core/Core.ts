import { applyTianGongDamageBoosts, getCards } from '../cards'
import {
  isActiveCard,
  isSkillCard,
  type ActiveCard,
  type Card,
  type CardId,
  type SkillCard,
} from '../cards/Card'
import { CARD_IDS } from '../cards/cardIds'
import type { CuiHua } from '../cards/jianxinshi/CuiHua'
import type { GongMing } from '../cards/jianxinshi/GongMing'
import { getCard } from '../cards/shared'
import { RefreshableStackedBuff } from '../utils/RefreshableStackedBuff'
import { Damage } from './Damage'
import { Fire } from './Fire'
import { Ice } from './Ice'
import { Queue } from './Queue'
import { Thunder } from './Thunder'
import { Wood } from './Wood'

export const ACTIVATION_THRESHOLD = 10000
export const CATALYSIS_DURATION = 15
export const CATALYSIS_BOOST_PER_LAYER = 0.1
export const MIN_SKILL_EFFICIENCY = 0.25
export const MAX_SKILL_EFFICIENCY = 1

export interface CardOptions {
  id: CardId
  level: number
}

export interface CoreOptions {
  cards: CardOptions[]
  duration: number
  sustainedDps: number
  useRandom: boolean
  useLightMode?: boolean
  enhancementLevel?: number
  skillEfficiency?: number
}

export class Core {
  readonly coreOptions: CoreOptions
  readonly queue: Queue
  readonly damage: Damage
  readonly fire: Fire
  readonly ice: Ice
  readonly thunder: Thunder
  readonly wood: Wood
  readonly cardsMap = new Map<CardId, Card>()
  readonly actions: ActiveCard[] = []
  private _activeSkill?: SkillCard
  private _lingYunValue = 0
  private readonly _catalysis: RefreshableStackedBuff

  constructor(coreOptions: CoreOptions) {
    this.coreOptions = coreOptions
    this.queue = new Queue()
    this.damage = new Damage(this)
    this.fire = new Fire(this, this.damage)
    this.ice = new Ice(this.damage)
    this.thunder = new Thunder(this.damage)
    this.wood = new Wood(this.damage)
    this._catalysis = new RefreshableStackedBuff(this.queue)

    applyTianGongDamageBoosts(this)
    getCards(this).forEach((card) => {
      this.cardsMap.set(card.id, card)
      if (isActiveCard(card)) this.actions.push(card)
      if (isSkillCard(card)) this._activeSkill = card
    })
  }

  get activeSkill() {
    return this._activeSkill
  }

  get skillEfficiency() {
    const raw = this.coreOptions.skillEfficiency
    if (raw === undefined || Number.isNaN(raw)) return MAX_SKILL_EFFICIENCY
    return Math.min(MAX_SKILL_EFFICIENCY, Math.max(MIN_SKILL_EFFICIENCY, raw))
  }

  get lingYunValue() {
    return this._lingYunValue
  }

  get catalysisLayers() {
    return this._catalysis.layers
  }

  get lingYunValueMultiplier() {
    return 1 + this._catalysis.layers * CATALYSIS_BOOST_PER_LAYER
  }

  addCatalysis(count = 1) {
    const maxLayers =
      getCard<CuiHua>(this, CARD_IDS.cuiHua)?.maxCatalysisLayers ?? 1
    this._catalysis.add(CATALYSIS_DURATION, maxLayers, count)
  }

  addLingYunValue(value: number) {
    if (value <= 0) return

    this._lingYunValue += value * this.lingYunValueMultiplier

    while (this._lingYunValue >= ACTIVATION_THRESHOLD) {
      this._lingYunValue -= ACTIVATION_THRESHOLD
      this.triggerActivation()
    }
  }

  triggerActivation() {
    getCard<CuiHua>(this, CARD_IDS.cuiHua)?.onActivation()
    getCard<GongMing>(this, CARD_IDS.gongMing)?.onActivation()
    this._activeSkill?.onActivate()
  }

  exec() {
    for (let time = 0; time < this.coreOptions.duration; time++) {
      this.tick()
    }
  }

  reset() {
    this.queue.reset()
    this.damage.reset()
    this.fire.reset()
    this.ice.reset()
    this.thunder.reset()
    this.wood.reset()
    this._lingYunValue = 0
    this._catalysis.reset()
    applyTianGongDamageBoosts(this)
    this.cardsMap.forEach((card) => card.reset())
  }

  private tick() {
    this.queue.process(0.5)
    this.actions.forEach((card) => card.tick())
    this.queue.process(0.5)
    this.damage.commitTick()
  }
}
