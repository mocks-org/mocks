import { clearAttempt } from '#lib/utils/attempt-storage';
import { clearExamTimer } from '#lib/utils/exam-timer-storage';

/**
 * Drop the attempt and its timer for one exam. Start actions call this before
 * navigating so the attempt page always begins a fresh session and shows its
 * opening countdown instead of resuming a finished or abandoned attempt.
 *
 * The chosen time limit is kept, the exam page writes it separately and the
 * attempt reads  it when it creates the attempt.
 */
export function clearAttemptSession(examSlug: string): void {
	clearExamTimer(examSlug);
	clearAttempt(examSlug);
}
