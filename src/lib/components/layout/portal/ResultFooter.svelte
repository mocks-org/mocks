<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Exam } from '#lib/domain/types';
	import Button from '#lib/components/ui/Buttons.svelte';
	import ExamExitDialog from '#lib/components/layout/portal/ExamExitDialog.svelte';
	import { clearAttemptSession } from '#lib/utils/attempt-session';

	// Icons
	import IconArrowUp from '~icons/oxy/arrow-up';

	interface Props {
		exam: Exam;
	}

	let { exam }: Props = $props();

	let restartDialogOpen = $state(false);

	const attemptHref = $derived(resolve('/portal/[exam]/attempt', { exam: exam.slug }));

	/**
	 * Escape targets this control. Focus moves to the page heading rather than
	 * staying on the button, so the reading cursor returns to the top of the
	 * results.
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

	/**
	 * Start clears the finished attempt before navigating, so the attempt page
	 * begins a fresh session with its opening countdown. The dialog asks first,
	 * because the score is gone once the attempt is cleared.
	 */
	function examAgain() {
		clearAttemptSession(exam.slug);
		void navigateAway(attemptHref);
	}
</script>

<footer class="fixed inset-x-0 bottom-0 z-20 border-t border-on-surface-muted bg-surface-accent">
	<div
		class="mx-auto flex min-h-11 w-full max-w-8xl flex-wrap items-center justify-between gap-2 p-2 sm:px-4"
	>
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
		</div>

		<Button
			size="sm"
			type="button"
			aria-haspopup="dialog"
			onclick={() => (restartDialogOpen = true)}
		>
			Exam again
		</Button>
	</div>
</footer>

<ExamExitDialog
	open={restartDialogOpen}
	onOpenChange={(open) => (restartDialogOpen = open)}
	onconfirm={examAgain}
	title="Start the exam again?"
	description="Your score and answers for this attempt will be cleared, and a new attempt will begin with the opening countdown."
	confirmLabel="Start again"
	cancelLabel="Keep these results"
/>
