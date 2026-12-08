<script lang="ts">
	import { browser } from '$app/env';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Exam } from '#lib/domain/types';
	import ExamExitDialog from '#lib/components/layout/portal/ExamExitDialog.svelte';
	import SessionFooter from '#lib/components/layout/portal/SessionFooter.svelte';
	import Button from '#lib/components/ui/Buttons.svelte';
	import type { AttemptNav } from '#lib/utils/attempt-nav.svelte';
	import {
		clearPracticeSession,
		practiceCounts,
		readPracticeSession
	} from '#lib/utils/practice-storage';

	// Icons
	import IconArrowRight from '~icons/oxy/arrow-right';

	interface Props {
		exam: Exam;
		nav: AttemptNav;
	}

	let { exam, nav }: Props = $props();

	let exitDialogOpen = $state(false);
	let endDialogOpen = $state(false);
	let endChecked = $state(0);
	let endSkipped = $state(0);
	let allowNavigation = false;

	const examHref = $derived(resolve('/portal/[exam]', { exam: exam.slug }));
	const summaryHref = $derived(resolve('/portal/[exam]/practice/summary', { exam: exam.slug }));
	const isLast = $derived(nav.total > 0 && nav.currentIndex === nav.total - 1);

	// Leaving the session should not leave the browser stuck in fullscreen
	onMount(() => {
		// The menu closes before the dialog opens, so the dialog captures the
		// trigger as the element to restore focus to.
		const openExit = () => requestAnimationFrame(() => (exitDialogOpen = true));
		const openEnd = () => requestAnimationFrame(() => openEndDialog());

		window.addEventListener('mocks:practice-open-exit', openExit);
		window.addEventListener('mocks:practice-open-end', openEnd);

		return () => {
			window.removeEventListener('mocks:practice-open-exit', openExit);
			window.removeEventListener('mocks:practice-open-end', openEnd);

			if (browser && document.fullscreenElement) {
				void document.exitFullscreen().catch(() => {
					// Ignore if the browser has already left fullscreen
				});
			}
		};
	});

	// Browser Back is Leave practice, not a silent return to the exam page. A
	// confirmed Exit or the summary is allowed through.
	beforeNavigate(({ to, cancel, willUnload }) => {
		if (!browser || willUnload || !to || allowNavigation) return;

		const target = to.route.id ?? '';
		if (target === '/portal/[exam]/practice' || target === '/portal/[exam]/practice/summary') {
			return;
		}

		cancel();
		// Close the Review dialog if it is open before stacking the exit dialog
		window.dispatchEvent(new Event('mocks:practice-exit-request'));
		exitDialogOpen = true;
	});

	async function navigateAway(href: string) {
		allowNavigation = true;

		try {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- href is built with resolve().
			await goto(href);
		} finally {
			allowNavigation = false;
		}
	}

	function confirmExit() {
		clearPracticeSession(exam.slug);
		void navigateAway(examHref);
	}

	function openEndDialog() {
		const session = readPracticeSession(exam.slug);
		const counts = session
			? practiceCounts(session)
			: { total: 0, checked: 0, correct: 0, wrong: 0, skipped: 0 };

		endChecked = counts.checked;
		endSkipped = counts.skipped;
		endDialogOpen = true;
	}

	function confirmEnd() {
		void navigateAway(summaryHref);
	}
</script>

<SessionFooter {nav}>
	{#snippet action()}
		{#if isLast}
			<Button
				variant="danger"
				size="sm"
				type="button"
				class="px-2 sm:px-4"
				aria-haspopup="dialog"
				onclick={openEndDialog}
			>
				End session
			</Button>
		{:else}
			<Button
				variant="secondary"
				size="sm"
				type="button"
				class="px-2 sm:px-4"
				onclick={() => nav.goTo(nav.currentIndex + 1)}
			>
				Next
				<IconArrowRight class="size-4" aria-hidden="true" />
			</Button>
		{/if}
	{/snippet}
</SessionFooter>

{#snippet endSummary()}
	<dl class="mt-4 grid min-w-0 grid-cols-2 gap-2">
		<div
			class="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg border border-surface-muted bg-light px-3 py-2 sm:flex-col sm:items-start sm:justify-between sm:gap-1"
		>
			<dt
				class="min-w-0 text-xs font-semibold tracking-wide wrap-anywhere text-on-surface-muted uppercase"
			>
				Checked
			</dt>
			<dd class="shrink-0 font-mono text-lg font-bold text-dark tabular-nums">{endChecked}</dd>
		</div>

		<div
			class="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg border border-surface-muted bg-light px-3 py-2 sm:flex-col sm:items-start sm:justify-between sm:gap-1"
		>
			<dt
				class="min-w-0 text-xs font-semibold tracking-wide wrap-anywhere text-on-surface-muted uppercase"
			>
				Skipped
			</dt>
			<dd class="shrink-0 font-mono text-lg font-bold text-dark tabular-nums">{endSkipped}</dd>
		</div>
	</dl>
{/snippet}

<ExamExitDialog
	open={exitDialogOpen}
	onOpenChange={(open) => (exitDialogOpen = open)}
	onconfirm={confirmExit}
	title="Leave practice?"
	description="Your practice answers will be cleared and you will return to the exam page."
	confirmLabel="Leave practice"
	cancelLabel="Stay in practice"
/>

<ExamExitDialog
	open={endDialogOpen}
	onOpenChange={(open) => (endDialogOpen = open)}
	onconfirm={confirmEnd}
	title="End the practice session?"
	description="Unchecked questions count as skipped, not incorrect. The summary keeps your session until you leave it."
	content={endSummary}
	confirmLabel="End session"
	cancelLabel="Keep practicing"
/>
