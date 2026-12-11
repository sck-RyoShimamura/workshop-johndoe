export const workMinutes = 25;

const durations = { work: workMinutes * 60_000, break: 5 * 60_000 };

export class Timer {
  #phase = 'work';
  #remaining = null;
  #deadline = null;

  get phase() {
    return this.#phase;
  }

  get duration() {
    return durations[this.#phase];
  }

  get running() {
    return this.#deadline !== null;
  }

  get paused() {
    return !this.running && this.#remaining !== null;
  }

  remaining(now) {
    return this.running ? Math.max(0, this.#deadline - now) : this.#remaining ?? this.duration;
  }

  start(now) {
    if (!this.running) {
      this.#deadline = now + this.remaining(now);
    }
  }

  pause(now) {
    if (this.running) {
      this.#remaining = this.remaining(now);
      this.#deadline = null;
    }
  }

  reset() {
    this.#remaining = null;
    this.#deadline = null;
  }

  finishIfDue(now) {
    if (!this.running || now < this.#deadline) {
      return null;
    }

    const finished = { phase: this.#phase, at: this.#deadline };
    this.#phase = this.#phase === 'work' ? 'break' : 'work';
    this.reset();
    return finished;
  }
}
