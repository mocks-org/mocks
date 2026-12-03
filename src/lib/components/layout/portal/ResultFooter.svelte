<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Exam } from '#lib/domain/types';
	import ExamExitDialog from '#lib/components/layout/portal/ExamExitDialog.svelte';
	import Button from '#lib/components/ui/Buttons.svelte';
	import { clearAttempt } from '#lib/utils/attempt-storage';
	import { clearExamTimer } from '#lib/utils/exam-timer-storage';

	// Icons
	import IconExit from '~icons/oxy/square-arrow-right-exit';
	import IconArrowUp from '~icons/oxy/arrow-up';

	interface Props {
		exam: Exam;
	}

	let { exam }: Props = $props();

	let exitDialogOpen = $state(false);

	const examHref = $derived(resolve('/portal/[exam]', { exam: exam.slug }));
	const startHref = $derived(resolve('/portal/[exam]/start', { exam: exam.slug }));

	/**
	 * The attempt is what the results were scored from, so leaving the page
	 * clears it. Otherwise Start would resume a finished attempt instead of
	 * drawing a new one.
	 */
	function clearSession() {
		clearExamTimer(exam.slug);
		clearAttempt(exam.slug);
	}

	/**
	 * Escape targets this control, so it must come before Leave exam. Tab from
	 * here reaches the exit. Focus moves to the page heading rather than staying
	 * on the button, so the reading cursor returns to the top of the results.
	 */
	function backToTop() {
		window.scrollTo(0, 0);
		// preventScroll keeps the focus move from fighting the scroll above.
		document.getElementById('results-heading')?.focus({ preventScroll: true });
	}

	async function navigateAway(href: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- href is built with resolve().
		await goto(href);
	}

	function confirmLeave() {
		clearSession();
		void navigateAway(examHref);
	}

	/**
	 * The lobby drops the attempt and timer itself, but clearing here keeps the
	 * results page from being reachable by Back with a half-cleared session.
	 */
	function examAgain() {
		clearSession();
		void navigateAway(startHref);
	}
</script>

<footer
	class="fixed inset-x-0 bottom-0 z-20 border-t border-on-surface-muted bg-surface-accent px-2 py-1 sm:px-4"
>
	<div class="mx-auto flex w-full max-w-8xl items-center justify-between gap-4">
		<div class="flex min-w-0 items-center gap-2 text-xs font-semibold">
			<Button
				variant="ghost"
				size="sm"
				type="button"
				id="results-top"
				class="min-w-11 px-2 sm:px-4"
				aria-label="Back to top"
				onclick={backToTop}
			>
				<IconArrowUp class="size-4" aria-hidden="true" />
				<span class="hidden sm:inline">Back to top</span>
			</Button>

			<Button
				variant="ghost"
				size="sm"
				type="button"
				aria-haspopup="dialog"
				id="results-exit"
				aria-label="Leave exam"
				onclick={() => (exitDialogOpen = true)}
			>
				<IconExit class="size-4" aria-hidden="true" />
				<span>Leave<span class="hidden sm:inline">&nbsp;exam</span></span>
			</Button>
		</div>

		<Button size="sm" type="button" onclick={examAgain}>Exam again</Button>
	</div>
</footer>

<ExamExitDialog
	open={exitDialogOpen}
	onOpenChange={(open) => (exitDialogOpen = open)}
	onconfirm={confirmLeave}
	title="Leave the results?"
	description="Your score and answers for this attempt will be cleared and you will return to the exam page."
	confirmLabel="Leave exam"
	cancelLabel="Stay on results"
/>
