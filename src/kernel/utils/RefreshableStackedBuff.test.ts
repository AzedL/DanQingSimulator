import { describe, expect, it } from 'vitest'
import { Queue } from '../core/Queue'
import { RefreshableStackedBuff } from './RefreshableStackedBuff'

describe('RefreshableStackedBuff', () => {
  it('按上限叠加层数，刷新后一起延长并一起过期', () => {
    const queue = new Queue()
    const buff = new RefreshableStackedBuff(queue)

    buff.add(15, 2)
    expect(buff.layers).toBe(1)

    queue.process(10)
    expect(buff.layers).toBe(1)

    buff.add(15, 2)
    expect(buff.layers).toBe(2)

    // 超过首次 15s 节点，仍保留全部 2 层
    queue.process(10)
    expect(buff.layers).toBe(2)

    // 达到刷新后 15s，全部一起过期
    queue.process(5)
    expect(buff.layers).toBe(0)
  })

  it('不超过最大层数上限', () => {
    const queue = new Queue()
    const buff = new RefreshableStackedBuff(queue)

    buff.add(15, 1)
    buff.add(15, 1)
    expect(buff.layers).toBe(1)
  })

  it('reset 清空层数并使旧过期任务失效', () => {
    const queue = new Queue()
    const buff = new RefreshableStackedBuff(queue)

    buff.add(5, 2)
    buff.reset()
    expect(buff.layers).toBe(0)

    buff.add(10, 2)
    queue.process(5)
    expect(buff.layers).toBe(1)
  })
})
