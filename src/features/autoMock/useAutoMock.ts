import { useEffect, useMemo, useRef, useState } from 'react'
import type { CardId, CardOptions, CoreOptions } from '@/kernel'
import { toInt } from '@/kernel/utils/math'
import {
  jianXinShiList,
  lingYunList,
  skillList,
  type CardGroup,
  type ManualJianXinShiSelection,
} from '@/features/config/simulatorUi'
import { AUTO_MOCK_TOP_RESULT_COUNT } from '@/features/config/simulatorDefaults'
import { getAutoMockMaxCombinations } from './autoMockSettings'
import {
  mergeAutoMockResults,
  type AutoMockItem,
  type AutoMockResult,
} from './autoMock'
import { getAutoMockWorkerCount } from './autoMockWorkerPool'
import type {
  AutoMockWorkerError,
  AutoMockWorkerSuccess,
} from './autoMock.worker'

const cardNames = new Map(
  [...skillList, ...jianXinShiList, ...lingYunList].map((card) => [
    card.value,
    card.label,
  ]),
)
const skillIds = new Set(skillList.map((card) => card.value))
const jianXinShiIdsSet = new Set(jianXinShiList.map((card) => card.value))

function formatAutoMockCard(card: CardOptions) {
  const name = cardNames.get(card.id) ?? card.id
  if (skillIds.has(card.id)) return name
  return `${name}${card.level}级`
}

export interface AutoMockViewItem {
  combinationIndex: number
  cards: string
  damage: number
  dps: number
  cardOptions: CardOptions[]
  skillGroup: CardGroup
  jianXinShi: ManualJianXinShiSelection
  jianXinShiLevel: number
}

export function useAutoMock(
  coreOptions: CoreOptions,
  targetCardIds: CardId[],
  additionalValue: string,
  whitelistEnabled: boolean,
  jianXinShiIds: (CardId | undefined)[],
  jianXinShiLevel: number,
) {
  const [autoMockLengthOverflow, setAutoMockLengthOverflow] =
    useState(false)
  const [autoMockError, setAutoMockError] = useState('')
  const [autoMockCurrent, setAutoMockCurrent] = useState(0)
  const [items, setItems] = useState<AutoMockItem[]>([])
  const [isAutoMockRunning, setIsAutoMockRunning] = useState(false)
  const workersRef = useRef<Worker[]>([])
  const requestIdRef = useRef(0)

  const autoMockResult = useMemo<AutoMockViewItem[]>(
    () =>
      items.map((item) => {
        const skill = skillList.find((card) =>
          item.cards.some((itemCard) => itemCard.id === card.value),
        )!
        const skillCard = item.cards.find((card) =>
          skillIds.has(card.id),
        )
        const jianXinShiCard = item.cards.find((card) =>
          jianXinShiIdsSet.has(card.id),
        )
        const lingYunCardOptions = item.cards.filter(
          (card) =>
            !skillIds.has(card.id) && !jianXinShiIdsSet.has(card.id),
        )
        const orderedCards = [
          ...(skillCard ? [skillCard] : []),
          ...(jianXinShiCard ? [jianXinShiCard] : []),
          ...lingYunCardOptions,
        ]

        return {
          combinationIndex: item.combinationIndex,
          cards: orderedCards.map(formatAutoMockCard).join(' + '),
          damage: item.damage,
          dps: item.dps,
          cardOptions: lingYunCardOptions,
          skillGroup: skill.group,
          jianXinShi: jianXinShiCard?.id ?? '',
          jianXinShiLevel: jianXinShiCard?.level ?? 0,
        }
      }),
    [items],
  )

  useEffect(() => {
    return () => {
      workersRef.current.forEach((worker) => worker.terminate())
      workersRef.current = []
    }
  }, [])

  function execAutoMock(onDone?: () => void) {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    workersRef.current.forEach((worker) => worker.terminate())
    workersRef.current = []

    const isMobile = window.matchMedia('(pointer: coarse)').matches
    const workerCount = getAutoMockWorkerCount(
      whitelistEnabled,
      isMobile,
      navigator.hardwareConcurrency,
    )
    const maxCombinations = getAutoMockMaxCombinations()
    const topCount = AUTO_MOCK_TOP_RESULT_COUNT
    const results: AutoMockResult[] = []
    let settled = false

    const terminateWorkers = () => {
      workersRef.current.forEach((worker) => worker.terminate())
      workersRef.current = []
    }

    const fail = (message: string) => {
      if (settled || requestId !== requestIdRef.current) return
      settled = true
      terminateWorkers()
      setIsAutoMockRunning(false)
      setAutoMockError(message)
      console.error(message)
    }

    const handleMessage = (
      event: MessageEvent<
        AutoMockWorkerSuccess | AutoMockWorkerError
      >,
    ) => {
      const message = event.data
      if (
        settled ||
        message.requestId !== requestIdRef.current ||
        message.requestId !== requestId
      ) {
        return
      }
      if (message.type === 'error') {
        fail(message.message)
        return
      }

      results.push(message)
      if (results.length !== workerCount) return

      settled = true
      const result = mergeAutoMockResults(results, topCount)
      terminateWorkers()
      setIsAutoMockRunning(false)
      setAutoMockLengthOverflow(result.overflow)
      setItems(result.items)
      setAutoMockCurrent(0)
      onDone?.()
    }

    try {
      const workers: Worker[] = []
      workersRef.current = workers
      for (
        let workerIndex = 0;
        workerIndex < workerCount;
        workerIndex += 1
      ) {
        const worker = new Worker(
          new URL('./autoMock.worker.ts', import.meta.url),
          { type: 'module' },
        )
        worker.onmessage = handleMessage
        worker.onerror = (event) => fail(event.message)
        workers.push(worker)
      }
      setAutoMockError('')
      setIsAutoMockRunning(true)

      workers.forEach((worker, workerIndex) => {
        worker.postMessage({
          requestId,
          coreOptions,
          targetCardIds,
          resultCardIds: [
            ...skillList,
            ...jianXinShiList,
            ...lingYunList,
          ].map((card) => card.value),
          additionalValue: Math.max(0, toInt(additionalValue)),
          maxCombinations,
          topCount,
          workerIndex,
          workerCount,
          jianXinShiIds,
          jianXinShiLevel,
        })
      })
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error))
    }
  }

  return {
    autoMockLengthOverflow,
    autoMockError,
    autoMockCurrent,
    setAutoMockCurrent,
    autoMockResult,
    isAutoMockRunning,
    execAutoMock,
  }
}
