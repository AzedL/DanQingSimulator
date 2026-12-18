export class CooldownTime {
  private _currentTime: number
  private _time: number
  private _isReady: boolean = false
  private _isDefaultReady: boolean = false
  private _defaultTick: number = 1

  // when isDefaultReady is false, it becomes ready for the first time at second time + 1 (0-indexed tick `time`).
  constructor(time: number, isDefaultReady = false, defaultTick = 1) {
    this._time = time
    this._isDefaultReady = isDefaultReady
    this._defaultTick = defaultTick

    this._currentTime = time
    this._isReady = isDefaultReady
  }

  get isReady() {
    return this._isReady
  }

  get time() {
    return this._time
  }

  public tick(t: number = this._defaultTick) {
    if (!t) return

    t = t % this._time || this._defaultTick
    const time = this._currentTime - t
    if (time > 0) {
      this._currentTime = time
    } else if (time === 0) {
      this._currentTime = this._time
      this._isReady = true
    } else {
      this._currentTime = time + this._time
      this._isReady = true
    }
  }

  // Clamp cooldown reduction at ready without retaining excess overflow.
  public reduce(amount: number) {
    if (amount <= 0 || this._isReady) return

    this._currentTime -= amount
    if (this._currentTime <= 0) {
      this._currentTime = this._time
      this._isReady = true
    }
  }

  public settle() {
    const ready = this._isReady
    this._isReady = false
    return ready
  }

  public reset() {
    this._currentTime = this._time
    this._isReady = this._isDefaultReady
  }
}
