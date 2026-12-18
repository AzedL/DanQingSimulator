import type { Queue } from '../core/Queue'

interface BuffSession {}

export class RefreshableStackedBuff {
  private readonly _queue: Queue
  private _layers = 0
  private _current?: BuffSession

  constructor(queue: Queue) {
    this._queue = queue
  }

  get layers() {
    return this._layers
  }

  add(duration: number, maxLayers: number, count = 1) {
    if (count <= 0 || maxLayers <= 0) return

    this._layers = Math.min(this._layers + count, maxLayers)
    const session = {}
    this._current = session

    this._queue.enqueue(() => {
      if (this._current !== session) return

      this._current = undefined
      this._layers = 0
    }, duration)
  }

  reset() {
    this._layers = 0
    this._current = undefined
  }
}
