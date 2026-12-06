import { SvelteSet } from 'svelte/reactivity';

import {
	buildTimerMilestones,
	formatSpokenTimer,
	formatTimer,
	getDueAnnouncement,
	type TimerAnnouncementPriority,
	type TimerMilestone
} from '#lib/utils/exam-timer';
import {
	createExamTimer,
	pauseExamTimer,
	readExamTimer,
	resumeExamTimer,
	secondsRemaining,
	writeExamTimer,
	type StoredExamTimer
} from '#lib/utils/exam-timer-storage';

interface ExamTimerOptions {
	durationMinutes: number;
	examSlug: string;
	/**
	 * A paused session shows the duration without counting down. Only a running session
	 * starts the countdown and listens for the tab regaining focus.
	 */
	running?: boolean;
	onTimeUp?: () => void;
}

/**
 * The countdown for one attempt.
 * It lives outside the display component so the header menu and the clock
 * share one source of truth.
 */
export class ExamTimerSession {
	examSlug: string;
	running: boolean;

	durationSeconds = $state(0);
	remainingSeconds = $state(0);
	started = $state(false);
	paused = $state(false);
	collapsed = $state(false);
	politeAnnouncement = $state('');
	assertiveAnnouncement = $state('');

	#onTimeUp: (() => void) | undefined;
	#milestones: TimerMilestone[] = [];
	#previousSeconds = 0;
	#deadline: number | null = null;
	#acknowledged = new SvelteSet<number>();
	#intervalId: number | undefined;
	#listening = false;
	#announcementVersion = 0;
	#pendingAnnouncement: { text: string; priority: TimerAnnouncementPriority } | null = null;
	#storedTimer: StoredExamTimer | null = null;
	#timeUpNotified = false;

	constructor({ durationMinutes, examSlug, running = false, onTimeUp }: ExamTimerOptions) {
		this.examSlug = examSlug;
		this.running = running;
		this.#onTimeUp = onTimeUp;
		this.durationSeconds = Math.max(0, Math.floor(durationMinutes * 60));
		this.#milestones = buildTimerMilestones(this.durationSeconds);

		if (!running) {
			// A paused session previews the configured duration without counting down.
			this.started = false;
			this.paused = true;
			this.remainingSeconds = this.durationSeconds;
			this.#previousSeconds = this.durationSeconds;
		}
	}

	get displaySeconds(): number {
		return this.started ? this.remainingSeconds : this.durationSeconds;
	}

	get displayTime(): string {
		return formatTimer(this.displaySeconds);
	}

	get canTogglePaused(): boolean {
		return this.running && this.started && this.remainingSeconds > 0;
	}

	get modeDescription(): string {
		if (!this.started) {
			return 'Timer paused. It starts when the attempt begins. Pausing is available during the exam.';
		}

		return [
			this.paused ? 'Timer paused.' : '',
			this.collapsed
				? 'Half-hour timer announcements are off while the timer is hidden. The final 10, 5, and 1 minute warnings and time-up are still announced.'
				: 'Half-hour timer announcements are on.'
		]
			.filter(Boolean)
			.join(' ');
	}

	/**
	 * A paused session learns the chosen extension only after mount.
	 * No-op once started.
	 */
	updateDuration(durationMinutes: number): void {
		const seconds = Math.max(0, Math.floor(durationMinutes * 60));
		if (seconds === this.durationSeconds || this.started) return;

		this.durationSeconds = seconds;
		this.#milestones = buildTimerMilestones(seconds);

		if (!this.running) {
			this.remainingSeconds = seconds;
			this.#previousSeconds = seconds;
		}
	}

	start(): void {
		if (!this.running || this.started) return;

		const now = Date.now();
		const restored = readExamTimer(this.examSlug, this.durationSeconds, now);
		const timer = restored ?? createExamTimer(this.durationSeconds, now);

		this.#storedTimer = timer;
		// TODO(attempt): sessionStorage is temporary UI-prototype persistence.
		// Replace this with a server-issued D1 attempt deadline before launch.
		if (!restored) writeExamTimer(this.examSlug, timer);

		this.collapsed = timer.collapsed;
		this.paused = timer.paused;
		this.#deadline = timer.deadline;
		this.started = true;

		const initialSeconds = secondsRemaining(timer, now);
		this.remainingSeconds = initialSeconds;
		this.#previousSeconds = initialSeconds;

		if (initialSeconds === 0) {
			this.#timeUpNotified = true;
			this.#queueAnnouncement('Time is up.', 'assertive');
			this.#onTimeUp?.();
			return;
		}

		this.#listen();

		if (this.paused) {
			this.#queueAnnouncement(
				`Exam timer paused. ${formatSpokenTimer(initialSeconds)} remaining.`,
				'polite'
			);
			return;
		}

		this.#queueAnnouncement(
			`Exam timer ${restored ? 'resumed' : 'started'}. ${formatSpokenTimer(initialSeconds)} remaining.`,
			'polite'
		);

		this.#startInterval();
		this.#tick();
	}

	stop(): void {
		this.#stopInterval();
		this.#stopListening();
	}

	pause(): void {
		if (!this.started || this.paused || !this.#storedTimer) return;

		this.#storedTimer = pauseExamTimer(this.#storedTimer);
		this.remainingSeconds = this.#storedTimer.remainingSeconds;
		this.#deadline = null;
		this.paused = true;
		this.#pendingAnnouncement = null;
		this.#stopInterval();
		writeExamTimer(this.examSlug, this.#storedTimer);
		this.#queueAnnouncement(
			`Exam timer paused. ${formatSpokenTimer(this.remainingSeconds)} remaining.`,
			'polite'
		);
	}

	resume(): void {
		if (!this.started || !this.paused || !this.#storedTimer) return;

		this.#storedTimer = resumeExamTimer(this.#storedTimer);
		this.remainingSeconds = this.#storedTimer.remainingSeconds;
		this.#deadline = this.#storedTimer.deadline;
		this.paused = false;
		this.#previousSeconds = this.remainingSeconds;
		writeExamTimer(this.examSlug, this.#storedTimer);
		this.#startInterval();
		this.#queueAnnouncement(
			`Exam timer resumed. ${formatSpokenTimer(this.remainingSeconds)} remaining.`,
			'polite'
		);
	}

	togglePaused(): void {
		if (this.paused) {
			this.resume();
		} else {
			this.pause();
		}
	}

	toggleCollapsed(): void {
		this.collapsed = !this.collapsed;

		if (this.#storedTimer) {
			this.#storedTimer = { ...this.#storedTimer, collapsed: this.collapsed };
			writeExamTimer(this.examSlug, this.#storedTimer);
		}

		const message = !this.running
			? this.collapsed
				? 'Timer hidden. It will be visible when the exam starts.'
				: 'Timer shown.'
			: this.collapsed
				? 'Timer hidden. Half-hour announcements are off; the final warnings remain.'
				: 'Timer shown. Half-hour announcements are on.';

		this.#queueAnnouncement(message, 'polite');
	}

	#startInterval(): void {
		if (this.#intervalId !== undefined) return;
		this.#intervalId = window.setInterval(this.#tick, 250);
	}

	#stopInterval(): void {
		if (this.#intervalId === undefined) return;
		window.clearInterval(this.#intervalId);
		this.#intervalId = undefined;
	}

	#tick = (): void => {
		if (!this.started || this.paused || this.#deadline === null) return;

		const nextSeconds = Math.max(0, Math.ceil((this.#deadline - Date.now()) / 1000));

		if (nextSeconds === this.#previousSeconds) {
			this.#stopAtZero(nextSeconds);
			return;
		}

		const due = getDueAnnouncement(
			this.#previousSeconds,
			nextSeconds,
			this.#milestones,
			this.#acknowledged,
			this.collapsed
		);

		for (const seconds of due.acknowledged) this.#acknowledged.add(seconds);
		if (due.milestone) this.#announce(due.milestone);

		this.#previousSeconds = nextSeconds;
		this.remainingSeconds = nextSeconds;
		this.#stopAtZero(nextSeconds);
	};

	#stopAtZero(seconds: number): void {
		if (seconds !== 0 || this.#timeUpNotified) return;

		this.#timeUpNotified = true;
		this.#stopInterval();
		this.#onTimeUp?.();
	}

	#announce(milestone: TimerMilestone): void {
		const text =
			milestone.seconds === 0
				? 'Time is up.'
				: `${formatSpokenTimer(milestone.seconds)} remaining.`;
		this.#queueAnnouncement(text, milestone.priority);
	}

	#deliverAnnouncement(text: string, priority: TimerAnnouncementPriority): void {
		this.#announcementVersion += 1;

		if (priority === 'assertive') {
			this.assertiveAnnouncement = text;
			this.politeAnnouncement = '';
			return;
		}

		this.politeAnnouncement = text;
	}

	#queueAnnouncement(text: string, priority: TimerAnnouncementPriority): void {
		if (typeof document !== 'undefined' && document.hidden) {
			if (this.#pendingAnnouncement?.priority === 'assertive' && priority === 'polite') return;
			this.#pendingAnnouncement = { text, priority };
			return;
		}

		this.#deliverAnnouncement(text, priority);
	}

	/**
	 * Catch up after the tab was hidden, then deliver anything that was queued.
	 */
	#catchUp(): void {
		if (!this.started || this.paused || (typeof document !== 'undefined' && document.hidden)) {
			return;
		}

		const pending = this.#pendingAnnouncement;
		this.#pendingAnnouncement = null;
		const version = this.#announcementVersion;

		this.#tick();

		if (pending && version === this.#announcementVersion) {
			this.#deliverAnnouncement(pending.text, pending.priority);
		}
	}

	#handleFocus = (): void => this.#catchUp();

	#handleVisibilityChange = (): void => {
		if (!document.hidden) this.#catchUp();
	};

	#listen(): void {
		if (this.#listening || typeof window === 'undefined') return;
		this.#listening = true;
		window.addEventListener('focus', this.#handleFocus);
		document.addEventListener('visibilitychange', this.#handleVisibilityChange);
	}

	#stopListening(): void {
		if (!this.#listening) return;
		this.#listening = false;
		window.removeEventListener('focus', this.#handleFocus);
		document.removeEventListener('visibilitychange', this.#handleVisibilityChange);
	}
}
