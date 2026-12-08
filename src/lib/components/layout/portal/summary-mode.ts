import { resolve } from '$app/paths';
import type { Exam } from '#lib/domain/types';
import { clearAttemptSession } from '#lib/utils/attempt-session';
import { clearPracticeSession } from '#lib/utils/practice-storage';

/**
 * The results page and the practice summary share one chrome: a session header
 * with a leave button, and a fixed footer with Back to top and a restart.
 * Only the copy, the storage to clear and the restart route differ.
 */
export type SummaryKind = 'exam' | 'practice';

export interface SummaryMode {
	/** Visible "Leave" text, split so the trailing word can hide on phones. */
	leaveLead: string;
	leaveTrail: string;
	leaveAriaLabel: string;
	leaveDialog: {
		title: string;
		description: string;
		confirmLabel: string;
		cancelLabel: string;
	};
	leaveHref: string;
	againLabel: string;
	againDialog: {
		title: string;
		description: string;
		confirmLabel: string;
		cancelLabel: string;
	};
	againHref: string;
	/** Clear the finished session the summary was built from. */
	clear: () => void;
}

export function summaryMode(exam: Exam, kind: SummaryKind = 'exam'): SummaryMode {
	const examHref = resolve('/portal/[exam]', { exam: exam.slug });

	if (kind === 'practice') {
		return {
			leaveLead: 'Leave',
			leaveTrail: 'practice',
			leaveAriaLabel: 'Leave practice',
			leaveDialog: {
				title: 'Leave the practice summary?',
				description:
					'Your practice answers for this session will be cleared and you will return to the exam page.',
				confirmLabel: 'Leave practice',
				cancelLabel: 'Stay on the summary'
			},
			leaveHref: examHref,
			againLabel: 'Practice again',
			againDialog: {
				title: 'Start a new practice session?',
				description:
					'Your current practice answers will be cleared, and a new practice session will begin.',
				confirmLabel: 'Start again',
				cancelLabel: 'Keep this summary'
			},
			againHref: resolve('/portal/[exam]/practice', { exam: exam.slug }),
			clear: () => clearPracticeSession(exam.slug)
		};
	}

	return {
		leaveLead: 'Leave',
		leaveTrail: 'exam',
		leaveAriaLabel: 'Leave exam',
		leaveDialog: {
			title: 'Leave the results?',
			description:
				'Your score and answers for this attempt will be cleared and you will return to the exam page.',
			confirmLabel: 'Leave exam',
			cancelLabel: 'Stay on results'
		},
		leaveHref: examHref,
		againLabel: 'Exam again',
		againDialog: {
			title: 'Start the exam again?',
			description:
				'Your score and answers for this attempt will be cleared, and a new attempt will begin with the opening countdown.',
			confirmLabel: 'Start again',
			cancelLabel: 'Keep these results'
		},
		againHref: resolve('/portal/[exam]/attempt', { exam: exam.slug }),
		clear: () => clearAttemptSession(exam.slug)
	};
}
