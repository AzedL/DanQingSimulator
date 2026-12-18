import { CARD_IDS } from '../cards/cardIds'
import type { RongHuo } from '../cards/jianxinshi/RongHuo'
import { getCard } from '../cards/shared'
import type { Core } from './Core'
import type { Damage } from './Damage'

export class Fire {
  private readonly _core: Core
  private readonly _damage: Damage
  private _boost = 0

  constructor(core: Core, damage: Damage) {
    this._core = core
    this._damage = damage
  }

  add(damage: number, count: number, ...keys: string[]) {
    this.addWithoutMolten(damage, count, ...keys)
    getCard<RongHuo>(this._core, CARD_IDS.rongHuo)?.onFireDamage(count)
  }

  addWithoutMolten(damage: number, count: number, ...keys: string[]) {
    const value = damage * this._damage.boostMultiplier * (1 + this._boost)
    this._damage.add(value, count, ...keys)
  }

  addBoost(boost: number) {
    this._boost += boost
  }

  removeBoost(boost: number) {
    this._boost -= boost
  }

  reset() {
    this._boost = 0
  }
}
