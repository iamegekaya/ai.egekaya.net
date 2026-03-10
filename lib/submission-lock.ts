export interface SubmissionLock {
  current: boolean;
}

export function tryAcquireSubmissionLock(lock: SubmissionLock): boolean {
  if (lock.current) {
    return false;
  }

  lock.current = true;
  return true;
}

export function releaseSubmissionLock(lock: SubmissionLock): void {
  lock.current = false;
}
