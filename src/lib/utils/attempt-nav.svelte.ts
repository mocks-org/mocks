import { getContext, setContext } from 'svelte';

/**
 * Navigation state shared by a session page (the timed attempt or practice)
 * and the footer that renders below it.
 * The page owns the session, the footer only asks it to move.
 */
export class AttemptNav {
	currentIndex = $state(0);
	total = $state(0);

	/**
	 * Set by the attempt page while the opening countdown runs. The layout hides
	 * the session footer until the questions are ready.
	 */
	countingDown = $state(false);

	/** Set by the attempt page. */
	goTo: (index: number) => void = () => {};

	/** Set by the attempt page (opens the Review dialog). */
	onReview: () => void = () => {};

	/**
	 * Set by the footer.
	 * Returns focus to the Review button after its dialog closes.
	 */
	focusReview: () => void = () => {};
}

const ATTEMPT_NAV_KEY = Symbol('attempt-nav');

export function provideAttemptNav(nav: AttemptNav): void {
	setContext(ATTEMPT_NAV_KEY, nav);
}

export function getAttemptNav(): AttemptNav {
	const nav = getContext<AttemptNav | null>(ATTEMPT_NAV_KEY);

	if (!nav) {
		throw new Error('AttemptNav was requested outside the exam start layout.');
	}

	return nav;
}
