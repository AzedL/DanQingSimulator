import {
  Core,
  JIAN_XIN_SHI_CARD_IDS,
  type CardId,
  type CardOptions,
  type CoreOptions,
} from '../../kernel'
import { fixed } from '../../kernel/utils/math'
import { calculateDps } from '../simulator/result'

const MAX_CARD_LEVEL = 5
const JIAN_XIN_SHI_ID_SET = new Set<CardId>(JIAN_XIN_SHI_CARD_IDS)

export interface AutoMockInput {
  coreOptions: CoreOptions
  targetCardIds: CardId[]
  resultCardIds: CardId[]
  additionalValue: number
  maxCombinations: number
  topCount: number
  jianXinShiIds?: (CardId | undefined)[]
  jianXinShiLevel?: number
}

export interface AutoMockItem {
  cards: CardOptions[]
  damage: number
  dps: number
  combinationIndex: number
}

export interface AutoMockResult {
  length: number
  overflow: boolean
  items: AutoMockItem[]
}

export function countAutoMockCards(
  baseCards: CardOptions[],
  targetCardIds: CardId[],
  additionalValue: number,
) {
  if (additionalValue < 0) return 0
  return countDistributions(
    getCapacities(baseCards, targetCardIds),
    additionalValue,
  )
}

export function buildAutoMockCards(
  baseCards: CardOptions[],
  targetCardIds: CardId[],
  additionalValue: number,
) {
  if (additionalValue < 0) return []

  const capacities = getCapacities(baseCards, targetCardIds)
  const combinations: CardOptions[][] = []

  iterateDistributions(capacities, additionalValue, (increments) => {
    combinations.push(
      applyIncrements(baseCards, targetCardIds, increments),
    )
  })

  return combinations
}

export function runAutoMock(input: AutoMockInput): AutoMockResult {
  return runAutoMockPartition(input, 0, 1)
}

export function runAutoMockPartition(
  input: AutoMockInput,
  workerIndex: number,
  workerCount: number,
): AutoMockResult {
  if (
    !Number.isInteger(workerIndex) ||
    !Number.isInteger(workerCount) ||
    workerCount < 1 ||
    workerIndex < 0 ||
    workerIndex >= workerCount
  ) {
    throw new RangeError('Invalid auto mock worker partition')
  }

  const generatedLength = countAutoMockCards(
    input.coreOptions.cards,
    input.targetCardIds,
    input.additionalValue,
  )
  const jianXinShiCandidates = getJianXinShiCandidates(input)
  const length = (generatedLength || 1) * jianXinShiCandidates.length

  if (length > input.maxCombinations) {
    return { length, overflow: true, items: [] }
  }

  const items: AutoMockItem[] = []
  const resultIds = new Set(input.resultCardIds)

  const simulate = (cards: CardOptions[], combinationIndex: number) => {
    const options: CoreOptions = {
      ...input.coreOptions,
      cards,
      useRandom: false,
      useLightMode: true,
    }
    const core = new Core(options)
    core.exec()
    const output = core.damage.output()
    const item = {
      cards: cards.filter((card) => resultIds.has(card.id)),
      damage: fixed(output.totalDamage),
      dps: fixed(calculateDps(output, options)),
      combinationIndex,
    }

    insertTop(items, item, input.topCount)
  }

  let combinationIndex = 0
  const simulateJianXinShi = (cards: CardOptions[]) => {
    jianXinShiCandidates.forEach((jianXinShiId) => {
      const currentIndex = combinationIndex
      combinationIndex += 1
      if (currentIndex % workerCount !== workerIndex) return

      simulate(
        applyJianXinShi(cards, jianXinShiId, input.jianXinShiLevel ?? 0),
        currentIndex,
      )
    })
  }

  if (generatedLength === 0) {
    simulateJianXinShi(input.coreOptions.cards)
    return { length, overflow: false, items }
  }

  const capacities = getCapacities(
    input.coreOptions.cards,
    input.targetCardIds,
  )
  iterateDistributions(capacities, input.additionalValue, (increments) => {
    simulateJianXinShi(
      applyIncrements(
        input.coreOptions.cards,
        input.targetCardIds,
        increments,
      ),
    )
  })

  return { length, overflow: false, items }
}

function getJianXinShiCandidates(
  input: AutoMockInput,
): (CardId | undefined)[] {
  if (!input.jianXinShiIds?.length || (input.jianXinShiLevel ?? 0) <= 0) {
    return [undefined]
  }
  return [...new Set(input.jianXinShiIds)]
}

function applyJianXinShi(
  cards: CardOptions[],
  jianXinShiId: CardId | undefined,
  level: number,
) {
  const withoutJianXinShi = cards.filter(
    (card) => !JIAN_XIN_SHI_ID_SET.has(card.id),
  )
  if (!jianXinShiId || level <= 0) return withoutJianXinShi

  const [first, ...rest] = withoutJianXinShi
  return first
    ? [first, { id: jianXinShiId, level }, ...rest]
    : [{ id: jianXinShiId, level }]
}

export function mergeAutoMockResults(
  results: AutoMockResult[],
  topCount: number,
): AutoMockResult {
  if (results.length === 0) {
    return { length: 0, overflow: false, items: [] }
  }

  const length = results[0].length
  const overflow = results.some((result) => result.overflow)
  if (overflow) return { length, overflow: true, items: [] }

  const items: AutoMockItem[] = []
  results.forEach((result) => {
    result.items.forEach((item) => {
      insertTop(items, item, topCount)
    })
  })
  return { length, overflow: false, items }
}

function getCapacities(
  baseCards: CardOptions[],
  targetCardIds: CardId[],
) {
  const currentLevels = new Map(
    baseCards.map((card) => [card.id, card.level]),
  )
  return targetCardIds.map((id) =>
    Math.max(0, MAX_CARD_LEVEL - (currentLevels.get(id) ?? 0)),
  )
}

function applyIncrements(
  baseCards: CardOptions[],
  targetCardIds: CardId[],
  increments: number[],
) {
  const targetLevels = new Map<CardId, number>()
  targetCardIds.forEach((id, index) => {
    const currentLevel =
      baseCards.find((card) => card.id === id)?.level ?? 0
    targetLevels.set(id, currentLevel + increments[index])
  })

  const result = baseCards.map((card) => {
    const level = targetLevels.get(card.id)
    return level === undefined ? { ...card } : { ...card, level }
  })
  const existingIds = new Set(result.map((card) => card.id))

  targetCardIds.forEach((id) => {
    const level = targetLevels.get(id) ?? 0
    if (level > 0 && !existingIds.has(id)) {
      result.push({ id, level })
    }
  })

  return result
}

function iterateDistributions(
  capacities: number[],
  total: number,
  onDistribution: (distribution: number[]) => void,
) {
  const distribution = Array(capacities.length).fill(0)

  function visit(index: number, remain: number) {
    if (index === capacities.length) {
      if (remain === 0) onDistribution([...distribution])
      return
    }

    const maxValue = Math.min(capacities[index], remain)
    for (let value = 0; value <= maxValue; value++) {
      distribution[index] = value
      visit(index + 1, remain - value)
    }
  }

  visit(0, total)
}

function countDistributions(capacities: number[], total: number) {
  const maxTotal = capacities.reduce((sum, capacity) => sum + capacity, 0)
  if (total > maxTotal) return 0

  let counts = Array<number>(total + 1).fill(0)
  counts[0] = 1

  capacities.forEach((capacity) => {
    const next = Array<number>(total + 1).fill(0)
    counts.forEach((count, currentTotal) => {
      if (count === 0) return
      const maxValue = Math.min(capacity, total - currentTotal)
      for (let value = 0; value <= maxValue; value += 1) {
        next[currentTotal + value] += count
      }
    })
    counts = next
  })

  return counts[total]
}

function insertTop(
  items: AutoMockItem[],
  item: AutoMockItem,
  limit: number,
) {
  if (limit <= 0) return
  const index = items.findIndex(
    (current) =>
      item.dps > current.dps ||
      (item.dps === current.dps &&
        item.combinationIndex < current.combinationIndex),
  )
  items.splice(index === -1 ? items.length : index, 0, item)
  if (items.length > limit) items.pop()
}
