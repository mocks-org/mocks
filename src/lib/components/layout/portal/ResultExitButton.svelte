<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Exam } from '#lib/domain/types';
	import ExamExitDialog from '#lib/components/layout/portal/ExamExitDialog.svelte';
	import Button from '#lib/components/ui/Buttons.svelte';
	import { clearAttemptSession } from '#lib/utils/attempt-session';

	// Icons
	import IconExit from '~icons/oxy/square-arrow-right-exit';

	interface Props {
		exam: Exam;
	}

	let { exam }: Props = $props();

	let exitDialogOpen = $state(false);

	const examHref = $derived(resolve('/portal/[exam]', { exam: exam.slug }));

	/**
	 * The attempt is what the results were scored from, so leaving the page
	 * clears it. Otherwise Start would resume a finished attempt instead of
	 * drawing a new one.
	 */
	function confirmLeave() {
		clearAttemptSession(exam.slug);
		void goto(examHref);
	}
</script>

<Button
	variant="secondary"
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

<ExamExitDialog
	open={exitDialogOpen}
	onOpenChange={(open) => (exitDialogOpen = open)}
	onconfirm={confirmLeave}
	title="Leave the results?"
	description="Your score and answers for this attempt will be cleared and you will return to the exam page."
	confirmLabel="Leave exam"
	cancelLabel="Stay on results"
/>
