import { useEffect, useState } from 'react'
import './App.css'
import AutoMockSettingsDialog from '@/components/dialogs/AutoMockSettingsDialog'
import ChangelogDialog from '@/components/dialogs/ChangelogDialog'
import BasicConfigPanel from '@/components/panels/BasicConfigPanel'
import CardLoadoutPanel from '@/components/panels/CardLoadoutPanel'
import ResultPanel from '@/components/panels/ResultPanel'
import SimulationControlPanel from '@/components/panels/SimulationControlPanel'
import { mergeAutoMockCardIds } from '@/features/autoMock/autoMockSettings'
import { useAutoMock } from '@/features/autoMock/useAutoMock'
import { APP_VIEW_DEFAULTS } from '@/features/config/simulatorDefaults'
import {
  cardGroups,
  lingYunLevelValues,
  lingYunList,
  resolveAutoMockJianXinShiIds,
  tabValues,
} from '@/features/config/simulatorUi'
import { useSimulation } from '@/features/simulator/useSimulation'
import type { CardId } from '@/kernel'
import { updatedAt } from '@/lang/changelog'

const CHANGELOG_STORAGE_KEY = 'danqing-simulator:changelog-updated-at'

function shouldShowChangelog() {
  try {
    return localStorage.getItem(CHANGELOG_STORAGE_KEY) !== updatedAt
  } catch {
    return true
  }
}

function App() {
  const simulation = useSimulation()
  const [autoMockWhitelistEnabled, setAutoMockWhitelistEnabled] =
    useState(false)
  const [autoMockSettingsOpen, setAutoMockSettingsOpen] = useState(false)
  const [autoMockWhitelistCardIds, setAutoMockWhitelistCardIds] = useState<
    CardId[]
  >([])
  const [changelogOpen, setChangelogOpen] = useState(shouldShowChangelog)

  useEffect(() => {
    if (!changelogOpen) return

    try {
      localStorage.setItem(CHANGELOG_STORAGE_KEY, updatedAt)
    } catch {}
  }, [changelogOpen])

  const groupAutoMockCardIds = lingYunList
    .filter(
      (card) => card.group === simulation.simulationConfig.autoMockGroup,
    )
    .map((card) => card.value)
  const autoMockCardIds = mergeAutoMockCardIds(
    groupAutoMockCardIds,
    autoMockWhitelistEnabled,
    autoMockWhitelistCardIds,
  )
  const autoMockJianXinShiIds = resolveAutoMockJianXinShiIds(
    simulation.simulationConfig.autoMockJianXinShi,
    simulation.simulationConfig.autoMockGroup,
    simulation.simulationConfig.jianXinShiLevel,
  )
  const autoMock = useAutoMock(
    simulation.coreOptions,
    autoMockCardIds,
    simulation.simulationConfig.availableTianGongValue,
    autoMockWhitelistEnabled,
    autoMockJianXinShiIds,
    simulation.simulationConfig.jianXinShiLevel,
  )

  const [currentTabResult, setCurrentTabResult] = useState(
    APP_VIEW_DEFAULTS.currentTabResult,
  )
  const lingYunCount = simulation.cardsConfig.lingYunCards.reduce(
    (total, card) => total + (card.id ? card.level : 0),
    0,
  )
  const lingYunQuickGroups = cardGroups.map((label) => ({
    label,
    ids: lingYunList
      .filter((option) => option.group === label)
      .map((option) => option.value),
  }))

  function handleExecute() {
    if (simulation.simulationConfig.isAutoMock) {
      autoMock.execAutoMock(() => {
        setCurrentTabResult('autoMock')
      })
      return
    }

    simulation.execMock()
    setCurrentTabResult('mock')
  }

  return (
    <div className="mx-auto my-8 flex w-full max-w-7xl flex-col items-center justify-center overflow-hidden px-4 md:px-6">
      <BasicConfigPanel {...simulation.basicConfig} />

      <div className="mt-6 grid w-full items-start gap-6 lg:grid-cols-2">
        <CardLoadoutPanel
          title="天工机巧"
          addLabel="添加天工"
          cards={simulation.cardsConfig.lingYunCards}
          currentValue={lingYunCount}
          canAdd={simulation.cardsConfig.lingYunCards.length < lingYunList.length}
          quickGroups={lingYunQuickGroups}
          maxQuickLevel={5}
          levelValues={lingYunLevelValues}
          getCardList={(id) =>
            simulation.cardsConfig.getLingYunList(id, lingYunList)
          }
          handleAdd={simulation.cardsConfig.addLingYun}
          handleDelete={simulation.cardsConfig.deleteLingYun}
          handleCardChange={simulation.cardsConfig.changeLingYun}
          handleLevelChange={simulation.cardsConfig.changeLingYunLevel}
          handleGroupSelect={simulation.cardsConfig.selectLingYunGroup}
          handleAllLevelChange={
            simulation.cardsConfig.changeAllLingYunLevels
          }
        />

        <SimulationControlPanel
          currentTab={simulation.simulationConfig.currentTab}
          setCurrentTab={simulation.simulationConfig.setCurrentTab}
          tabValues={tabValues}
          isAutoMock={simulation.simulationConfig.isAutoMock}
          skillGroup={simulation.simulationConfig.skillGroup}
          setSkillGroup={simulation.simulationConfig.setSkillGroup}
          jianXinShi={simulation.simulationConfig.jianXinShi}
          autoMockJianXinShi={
            simulation.simulationConfig.autoMockJianXinShi
          }
          jianXinShiLevel={simulation.simulationConfig.jianXinShiLevel}
          setJianXinShi={simulation.simulationConfig.setJianXinShi}
          setAutoMockJianXinShi={
            simulation.simulationConfig.setAutoMockJianXinShi
          }
          setJianXinShiLevel={
            simulation.simulationConfig.setJianXinShiLevel
          }
          duration={simulation.simulationConfig.duration}
          setDuration={simulation.simulationConfig.setDuration}
          useRandom={simulation.simulationConfig.useRandom}
          setUseRandom={simulation.simulationConfig.setUseRandom}
          autoMockGroup={simulation.simulationConfig.autoMockGroup}
          setAutoMockGroup={simulation.simulationConfig.setAutoMockGroup}
          selectedTianGongValue={lingYunCount}
          availableTianGongValue={
            simulation.simulationConfig.availableTianGongValue
          }
          setAvailableTianGongValue={
            simulation.simulationConfig.setAvailableTianGongValue
          }
          onOpenAutoMockSettings={() => setAutoMockSettingsOpen(true)}
          isExecuting={
            simulation.simulationConfig.isAutoMock
              ? autoMock.isAutoMockRunning
              : false
          }
          onExecute={handleExecute}
        />
      </div>

      <ResultPanel
        currentTabResult={currentTabResult}
        setCurrentTabResult={setCurrentTabResult}
        tabValues={tabValues}
        mergeSameNameDamage={simulation.mergeSameNameDamage}
        setMergeSameNameDamage={simulation.setMergeSameNameDamage}
        mockResult={simulation.mockResult}
        autoMockLengthOverflow={autoMock.autoMockLengthOverflow}
        autoMockError={autoMock.autoMockError}
        autoMockCurrent={autoMock.autoMockCurrent}
        setAutoMockCurrent={autoMock.setAutoMockCurrent}
        autoMockResult={autoMock.autoMockResult}
        onAutoMockResultDoubleClick={(
          cards,
          skillGroup,
          jianXinShi,
          jianXinShiLevel,
        ) => {
          simulation.applyAutoMockResult(
            cards,
            skillGroup,
            jianXinShi,
            jianXinShiLevel,
          )
          setCurrentTabResult('mock')
        }}
      />

      <footer className="mt-2 w-full pb-2 pr-1 text-right">
        <a
          href="https://github.com/AzedL/DanQingSimulator"
          target="_blank"
          rel="noreferrer"
          className="text-xs text-slate-500 transition-colors hover:text-teal-700 focus-visible:text-teal-700 focus-visible:outline-none"
        >
          by 日暮戈薇@一剑诛仙
        </a>
      </footer>

      <AutoMockSettingsDialog
        open={autoMockSettingsOpen}
        setOpen={setAutoMockSettingsOpen}
        whitelistEnabled={autoMockWhitelistEnabled}
        setWhitelistEnabled={setAutoMockWhitelistEnabled}
        whitelistCardIds={autoMockWhitelistCardIds}
        setWhitelistCardIds={setAutoMockWhitelistCardIds}
      />

      <ChangelogDialog
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />
    </div>
  )
}

export default App
