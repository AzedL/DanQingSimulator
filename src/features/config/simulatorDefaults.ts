import { CARD_IDS } from '../../kernel'
import {
  AUTO_MOCK_JIAN_XIN_SHI,
  type AutoMockJianXinShiSelection,
  type CardGroup,
  type ManualJianXinShiSelection,
  type SimulatorTab,
} from './simulatorUi'

export interface BasicConfigDefaults {
  sustainedDps: string
  skillEfficiency: string
}

export interface SimulationConfigDefaults {
  currentTab: SimulatorTab
  skillGroup: CardGroup
  jianXinShi: ManualJianXinShiSelection
  jianXinShiLevel: number
  autoMockJianXinShi: AutoMockJianXinShiSelection
  duration: string
  useRandom: boolean
  autoMockGroup: CardGroup
  availableTianGongValue: string
}

export interface AppViewDefaults {
  currentTabResult: SimulatorTab
}

export const AUTO_MOCK_MAX_COMBINATIONS = 99999
export const AUTO_MOCK_TOP_RESULT_COUNT = 20
export const BASIC_CONFIG_DEFAULTS: BasicConfigDefaults = {
  sustainedDps: '0',
  skillEfficiency: '100',
}

export const SIMULATION_CONFIG_DEFAULTS: SimulationConfigDefaults = {
  currentTab: 'autoMock',
  skillGroup: '天火',
  jianXinShi: CARD_IDS.rongHuo,
  jianXinShiLevel: 3,
  autoMockJianXinShi: AUTO_MOCK_JIAN_XIN_SHI.recommended,
  duration: '510',
  useRandom: false,
  autoMockGroup: '天火',
  availableTianGongValue: '18',
}

export const APP_VIEW_DEFAULTS: AppViewDefaults = {
  currentTabResult: 'autoMock',
}
