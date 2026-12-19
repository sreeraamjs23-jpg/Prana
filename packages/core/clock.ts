/** One timebase per session. All timestamps are monotonic milliseconds. */
export class SessionClock {
  private origin: number
  private current = 0
  private stopped = false

  constructor(now: number) {
    if (!Number.isFinite(now)) throw new RangeError('Invalid start time')
    this.origin = now
  }

  get paused(): boolean {
    return this.stopped
  }

  get elapsed(): number {
    return this.current
  }

  sample(now: number): number {
    if (!this.stopped && Number.isFinite(now)) {
      // An animation frame can have an earlier timestamp than the input event.
      this.current = Math.max(this.current, now - this.origin)
    }
    return this.current
  }

  pause(now: number): void {
    this.sample(now)
    this.stopped = true
  }

  resume(now: number): void {
    if (!this.stopped || !Number.isFinite(now)) return
    this.origin = now - this.current
    this.stopped = false
  }
}
