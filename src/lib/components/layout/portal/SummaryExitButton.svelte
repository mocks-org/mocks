<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Exam } from '#lib/domain/types';
	import ExamExitDialog from '#lib/components/layout/portal/ExamExitDialog.svelte';
	import Button from '#lib/components/ui/Buttons.svelte';
	import { summaryMode, type SummaryKind } from '#lib/components/layout/portal/summary-mode';

	// Icons
	import IconExit from '~icons/oxy/square-arrow-right-exit';

	interface Props {
		exam: Exam;
		/** 'exam' for results, 'practice' for the practice summary. */
		mode?: SummaryKind;
	}

	let { exam, mode = 'exam' }: Props = $props();

	let exitDialogOpen = $state(false);

	const content = $derived(summaryMode(exam, mode));

	/**
	 * The session is what the summary was built from, so leaving the page
	 * clears it. Otherwise a restart would resume a finished session instead of
	 * drawing a new one.
	 */
	function confirmLeave() {
		content.clear();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- href is built with resolve().
		void goto(content.leaveHref);
	}
</script>

<Button
	variant="secondary"
	size="sm"
	type="button"
	aria-haspopup="dialog"
	id={mode === 'practice' ? 'practice-exit' : 'results-exit'}
	aria-label={content.leaveAriaLabel}
	onclick={() => (exitDialogOpen = true)}
>
	<IconExit class="size-4" aria-hidden="true" />
	<span>
		{content.leaveLead}<span class="hidden sm:inline">&nbsp;{content.leaveTrail}</span>
	</span>
</Button>

<ExamExitDialog
	open={exitDialogOpen}
	onOpenChange={(open) => (exitDialogOpen = open)}
	onconfirm={confirmLeave}
	title={content.leaveDialog.title}
	description={content.leaveDialog.description}
	confirmLabel={content.leaveDialog.confirmLabel}
	cancelLabel={content.leaveDialog.cancelLabel}
/>
