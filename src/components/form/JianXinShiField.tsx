import Button from '@/components/form/Button'
import SelectField from '@/components/form/SelectField'
import {
  AUTO_MOCK_JIAN_XIN_SHI,
  jianXinShiList,
  type AutoMockJianXinShiSelection,
  type ManualJianXinShiSelection,
} from '@/features/config/simulatorUi'
import type { CardId } from '@/kernel'
import lang from '@/lang/lang'
import { cn } from '@/lib/utils'

interface Props {
  value: AutoMockJianXinShiSelection | ManualJianXinShiSelection
  level: number
  isAutoMock?: boolean
  onChange: (value: AutoMockJianXinShiSelection) => void
  onLevelChange: (level: number) => void
}

const LEVELS = [1, 2, 3] as const

export default function JianXinShiField({
  value,
  level,
  isAutoMock = false,
  onChange,
  onLevelChange,
}: Props) {
  const selectValue: AutoMockJianXinShiSelection =
    value === '' ? AUTO_MOCK_JIAN_XIN_SHI.none : value
  const isNone = selectValue === AUTO_MOCK_JIAN_XIN_SHI.none

  const stoneOptions = jianXinShiList.map((item) => ({
    value: item.value as CardId,
    label: item.label,
    group: item.group === '通用' ? '通用' : '元素',
  }))

  const options: {
    value: AutoMockJianXinShiSelection
    label: string
    group?: string
  }[] = isAutoMock
    ? [
        {
          value: AUTO_MOCK_JIAN_XIN_SHI.recommended,
          label: lang.jianXinShiRecommended,
          group: '模式',
        },
        {
          value: AUTO_MOCK_JIAN_XIN_SHI.all,
          label: lang.jianXinShiAll,
          group: '模式',
        },
        {
          value: AUTO_MOCK_JIAN_XIN_SHI.none,
          label: lang.jianXinShiNone,
          group: '模式',
        },
        ...stoneOptions,
      ]
    : [
        {
          value: AUTO_MOCK_JIAN_XIN_SHI.none,
          label: lang.jianXinShiNone,
          group: '无',
        },
        ...stoneOptions,
      ]

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="shrink-0 text-sm font-medium">{lang.jianXinShi}</span>
      <div className="w-44">
        <SelectField
          value={selectValue}
          onChange={onChange}
          list={options}
        />
      </div>
      <div className="flex shrink-0 items-center gap-1.5 border-l border-pink-200 pl-3">
        {LEVELS.map((currentLevel) => (
          <Button
            key={currentLevel}
            variant="primary"
            disabled={isNone}
            aria-label={`${currentLevel}级`}
            aria-pressed={!isNone && level === currentLevel}
            className={cn(
              'size-7 rounded px-0 text-[10px] leading-none tabular-nums shadow-none',
              !isNone &&
                level === currentLevel &&
                'ring-2 ring-[#1cc5b3] ring-offset-2 ring-offset-pink-50',
            )}
            onClick={() => onLevelChange(currentLevel)}
          >
            {currentLevel}
          </Button>
        ))}
      </div>
    </div>
  )
}
