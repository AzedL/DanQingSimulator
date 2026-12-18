import { useMemo, useState } from 'react'
import {
  Core,
  type CardId,
  type CardOptions,
  type CoreOptions,
  type DamageOutput,
} from '@/kernel'
import { toInt, toNumber } from '@/kernel/utils/math'
import {
  BASIC_CONFIG_DEFAULTS,
  SIMULATION_CONFIG_DEFAULTS,
} from '@/features/config/simulatorDefaults'
import {
  lingYunList,
  skillCardIds,
  type AutoMockJianXinShiSelection,
  type CardGroup,
  type CardSelectOption,
  type ManualJianXinShiSelection,
} from '@/features/config/simulatorUi'
import { buildDamageDetails, mergeDamageDetails } from './result'

interface CardSelection {
  id: CardId | ''
  level: number
}

interface ManualResult {
  options: CoreOptions
  output: DamageOutput
}

export function useSimulation() {
  const [sustainedDps, setSustainedDps] = useState(
    BASIC_CONFIG_DEFAULTS.sustainedDps,
  )
  const [skillEfficiency, setSkillEfficiency] = useState(
    BASIC_CONFIG_DEFAULTS.skillEfficiency,
  )
  const [lingYunCards, setLingYunCards] = useState<CardSelection[]>([
    { id: '', level: 1 },
  ])
  const [currentTab, setCurrentTab] = useState(
    SIMULATION_CONFIG_DEFAULTS.currentTab,
  )
  const [skillGroup, setSkillGroup] = useState(
    SIMULATION_CONFIG_DEFAULTS.skillGroup,
  )
  const [jianXinShi, setJianXinShi] = useState<ManualJianXinShiSelection>(
    SIMULATION_CONFIG_DEFAULTS.jianXinShi,
  )
  const [jianXinShiLevel, setJianXinShiLevel] = useState(
    SIMULATION_CONFIG_DEFAULTS.jianXinShiLevel,
  )
  const [autoMockJianXinShi, setAutoMockJianXinShi] =
    useState<AutoMockJianXinShiSelection>(
      SIMULATION_CONFIG_DEFAULTS.autoMockJianXinShi,
    )
  const [duration, setDuration] = useState(
    SIMULATION_CONFIG_DEFAULTS.duration,
  )
  const [useRandom, setUseRandom] = useState(
    SIMULATION_CONFIG_DEFAULTS.useRandom,
  )
  const [autoMockGroup, setAutoMockGroup] = useState(
    SIMULATION_CONFIG_DEFAULTS.autoMockGroup,
  )
  const [availableTianGongValue, setAvailableTianGongValue] = useState(
    SIMULATION_CONFIG_DEFAULTS.availableTianGongValue,
  )
  const [manualResult, setManualResult] = useState<ManualResult>()
  const [mergeSameNameDamage, setMergeSameNameDamage] = useState(false)

  const isAutoMock = currentTab === 'autoMock'
  const simulationCards = useMemo(() => {
    const skill: CardOptions = {
      id: skillCardIds[isAutoMock ? autoMockGroup : skillGroup],
      level: 0,
    }
    const jianXinShiCards: CardOptions[] =
      !isAutoMock && jianXinShi && jianXinShiLevel > 0
        ? [{ id: jianXinShi, level: jianXinShiLevel }]
        : []

    return [
      skill,
      ...jianXinShiCards,
      ...lingYunCards
        .filter(
          (card): card is CardOptions =>
            card.id !== '' && card.level > 0,
        )
        .map(({ id, level }) => ({ id, level })),
    ]
  }, [
    autoMockGroup,
    isAutoMock,
    jianXinShi,
    jianXinShiLevel,
    lingYunCards,
    skillGroup,
  ])

  const normalizedSkillEfficiencyPercent = Math.min(
    100,
    Math.max(25, toNumber(skillEfficiency)),
  )

  const coreOptions = useMemo<CoreOptions>(
    () => ({
      cards: simulationCards,
      duration: Math.max(0, toInt(duration)),
      sustainedDps: Math.max(0, toNumber(sustainedDps)),
      skillEfficiency: normalizedSkillEfficiencyPercent / 100,
      useRandom: isAutoMock ? false : useRandom,
      enhancementLevel: 3,
    }),
    [
      duration,
      isAutoMock,
      normalizedSkillEfficiencyPercent,
      simulationCards,
      sustainedDps,
      useRandom,
    ],
  )

  const mockResult = useMemo(() => {
    if (!manualResult) return []
    const detail = buildDamageDetails(
      manualResult.output,
      manualResult.options,
    )
    const result = mergeSameNameDamage
      ? mergeDamageDetails(detail)
      : detail
    const total = result.find((item) => item.key === 'total')
    const items = result
      .filter((item) => item.key !== 'total')
      .sort((a, b) => b.dps - a.dps)
    return total ? [total, ...items] : items
  }, [manualResult, mergeSameNameDamage])

  function addLingYun() {
    setLingYunCards((current) =>
      current.length >= lingYunList.length
        ? current
        : [...current, { id: '', level: 1 }],
    )
  }

  function deleteLingYun(index: number) {
    setLingYunCards((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    )
  }

  function changeLingYun(index: number, value: CardId) {
    setLingYunCards((current) =>
      current.map((card, currentIndex) =>
        currentIndex === index ? { ...card, id: value } : card,
      ),
    )
  }

  function changeLingYunLevel(index: number, value: string) {
    setLingYunCards((current) =>
      current.map((card, currentIndex) =>
        currentIndex === index
          ? { ...card, level: toInt(value) }
          : card,
      ),
    )
  }

  function selectLingYunGroup(ids: CardId[]) {
    setLingYunCards(ids.map((id) => ({ id, level: 5 })))
  }

  function changeAllLingYunLevels(level: number) {
    setLingYunCards((current) =>
      current.map((card) => ({ ...card, level })),
    )
  }

  function getLingYunList(id: string, cardsList: CardSelectOption[]) {
    const ids = lingYunCards.map((card) => card.id)
    return cardsList.filter(
      (card) => card.value === id || !ids.includes(card.value),
    )
  }

  function execMock() {
    const options = { ...coreOptions, useLightMode: false }
    executeMock(options)
  }

  function applyAutoMockResult(
    cards: CardOptions[],
    group: CardGroup,
    selectedJianXinShi: ManualJianXinShiSelection,
    level: number,
  ) {
    const nextLingYunCards = cards.map(({ id, level }) => ({
      id,
      level,
    }))
    const nextCards: CardOptions[] = [
      { id: skillCardIds[group], level: 0 },
      ...(selectedJianXinShi && level > 0
        ? [{ id: selectedJianXinShi, level }]
        : []),
      ...nextLingYunCards,
    ]
    const options: CoreOptions = {
      cards: nextCards,
      duration: Math.max(0, toInt(duration)),
      sustainedDps: Math.max(0, toNumber(sustainedDps)),
      skillEfficiency: normalizedSkillEfficiencyPercent / 100,
      useRandom: false,
      useLightMode: false,
      enhancementLevel: 3,
    }

    setLingYunCards(nextLingYunCards)
    setSkillGroup(group)
    setJianXinShi(selectedJianXinShi)
    if (selectedJianXinShi && level > 0) {
      setJianXinShiLevel(level)
    }
    setUseRandom(false)
    setCurrentTab('mock')
    executeMock(options)
  }

  function executeMock(options: CoreOptions) {
    const core = new Core(options)
    core.exec()
    setManualResult({ options, output: core.damage.output() })
  }

  function normalizeSkillEfficiency() {
    setSkillEfficiency(String(normalizedSkillEfficiencyPercent))
  }

  return {
    basicConfig: {
      sustainedDps,
      setSustainedDps,
      skillEfficiency,
      setSkillEfficiency,
      normalizeSkillEfficiency,
    },
    cardsConfig: {
      lingYunCards,
      simulationCards,
      addLingYun,
      deleteLingYun,
      changeLingYun,
      changeLingYunLevel,
      selectLingYunGroup,
      changeAllLingYunLevels,
      getLingYunList,
    },
    simulationConfig: {
      currentTab,
      setCurrentTab,
      isAutoMock,
      skillGroup,
      setSkillGroup,
      jianXinShi,
      setJianXinShi,
      jianXinShiLevel,
      setJianXinShiLevel,
      autoMockJianXinShi,
      setAutoMockJianXinShi,
      duration,
      setDuration,
      useRandom,
      setUseRandom,
      autoMockGroup,
      setAutoMockGroup,
      availableTianGongValue,
      setAvailableTianGongValue,
    },
    coreOptions,
    mockResult,
    mergeSameNameDamage,
    setMergeSameNameDamage,
    execMock,
    applyAutoMockResult,
  }
}
