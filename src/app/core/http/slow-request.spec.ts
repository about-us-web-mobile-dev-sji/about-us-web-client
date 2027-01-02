import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { SLOW_REQUEST_MS, SlowRequestTracker } from './slow-request';

describe('SlowRequestTracker', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('flags a read only once it has waited past the threshold, and clears it when it ends', () => {
    const tracker = TestBed.inject(SlowRequestTracker);
    const response = new Subject<string>();
    const subscription = tracker.track(response).subscribe();

    vi.advanceTimersByTime(SLOW_REQUEST_MS - 1);
    expect(tracker.isSlow()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tracker.isSlow()).toBe(true);

    response.next('ok');
    response.complete();
    expect(tracker.isSlow()).toBe(false);
    subscription.unsubscribe();
  });

  it('never flags a read that answers in time, even when it fails or is cancelled', () => {
    const tracker = TestBed.inject(SlowRequestTracker);
    const failing = new Subject<string>();
    tracker.track(failing).subscribe({ error: () => undefined });
    failing.error(new Error('offline'));

    const cancelled = tracker.track(new Subject<string>()).subscribe();
    cancelled.unsubscribe();

    vi.advanceTimersByTime(SLOW_REQUEST_MS * 2);
    expect(tracker.isSlow()).toBe(false);
  });
});
