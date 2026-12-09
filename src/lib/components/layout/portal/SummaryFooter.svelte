<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Exam } from '#lib/domain/types';
	import Button from '#lib/components/ui/Buttons.svelte';
	import ExamExitDialog from '#lib/components/layout/portal/ExamExitDialog.svelte';
	import { summaryMode, type SummaryKind } from '#lib/components/layout/portal/summary-mode';

	// Icons
	import IconArrowUp from '~icons/oxy/arrow-up';

	interface Props {
		exam: Exam;
		/** 'exam' for results, 'practice' for the practice summary. */
		mode?: SummaryKind;
		/** Heading the Back to top button returns focus to. */
		headingId?: string;
		/** Back to top button id, targeted by the page's Escape handler. */
		topId?: string;
	}

	let {
		exam,
		mode = 'exam',
		headingId = 'results-heading',
		topId = 'results-top'
	}: Props = $props();

	let restartDialogOpen = $state(false);

	const content = $derived(summaryMode(exam, mode));

	/**
	 * Escape targets this control. Focus moves to the page heading rather than
	 * staying on the button, so the reading cursor returns to the top of the
	 * summary.
	 */
	function backToTop() {
		window.scrollTo(0, 0);
		// preventScroll keeps the focus move from fighting the scroll above.
		document.getElementById(headingId)?.focus({ preventScroll: true });
	}

	async function navigateAway(href: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- href is built with resolve().
		await goto(href);
	}

	/**
	 * Start clears the finished session before navigating, so the next run
	 * begins fresh. The dialog asks first, because the summary is gone once the
	 * session is cleared.
	 */
	function restart() {
		content.clear();
		void navigateAway(content.againHref);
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
				id={topId}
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
			{content.againLabel}
		</Button>
	</div>
</footer>

<ExamExitDialog
	open={restartDialogOpen}
	onOpenChange={(open) => (restartDialogOpen = open)}
	onconfirm={restart}
	title={content.againDialog.title}
	description={content.againDialog.description}
	confirmLabel={content.againDialog.confirmLabel}
	cancelLabel={content.againDialog.cancelLabel}
/>
