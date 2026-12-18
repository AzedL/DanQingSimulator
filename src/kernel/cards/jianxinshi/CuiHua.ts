import type { Core } from '../../core/Core'
import { Card } from '../Card'
import { CARD_IDS } from '../cardIds'

export class CuiHua extends Card {
  constructor(core: Core, level: number) {
    super(core, 'passive', CARD_IDS.cuiHua, '灵蕴催化', level)
  }

  protected init() {}

  get maxCatalysisLayers() {
    return this.level >= 1 ? 2 : 1
  }

  get activationDamageMultiplier() {
    return this.level >= 2 ? 1.9 : 1
  }

  onActivation() {
    if (this.level >= 3) {
      this.core.addCatalysis(1)
    }
  }

  reset() {}
}
