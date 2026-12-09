<script lang="ts">
	import type { PageProps } from './$types';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { AttemptQuestion } from '#lib/domain/types';
	import Button from '#lib/components/ui/Buttons.svelte';
	import ExamTitle from '#lib/components/ui/ExamTitle.svelte';
	import Seo from '#lib/components/seo/Seo.svelte';
	import ExamTimer from '#lib/components/layout/portal/ExamTimer.svelte';
	import SessionMenu from '#lib/components/layout/portal/SessionMenu.svelte';
	import QuestionPlayer from '#lib/components/layout/portal/QuestionPlayer.svelte';
	import ExamReviewDialog from '#lib/components/layout/portal/ExamReviewDialog.svelte';
	import StartCountdown from '#lib/components/layout/portal/StartCountdown.svelte';
	import SessionHeader from '#theme/SessionHeader.svelte';
	import { getAttemptNav } from '#lib/utils/attempt-nav.svelte';
	import { ExamTimerSession } from '#lib/utils/exam-timer-session.svelte';
	import {
		createAttempt,
		readAttempt,
		writeAttempt,
		type StoredAttempt
	} from '#lib/utils/attempt-storage';
	import { clearExamTimer } from '#lib/utils/exam-timer-storage';
	import { readExamDuration } from '#lib/utils/exam-duration';

	// Icons
	import IconLoadQuestion from '~icons/oxy/database-search';

	let { data }: PageProps = $props();

	// The footer that this layout renders is the attempt's navigation, so the
	// page publishes its handlers on the shared object.
	const nav = getAttemptNav();

	const questionsEndpoint = $derived(
		resolve('/portal/[exam]/attempt/questions', { exam: data.exam.slug })
	);
	const resultsHref = $derived(resolve('/portal/[exam]/results', { exam: data.exam.slug }));

	let attempt = $state<StoredAttempt | null>(null);
	let timer = $state<ExamTimerSession | null>(null);
	let loading = $state(true);
	let errorMessage = $state('');
	let announcement = $state('');
	let reviewOpen = $state(false);
	let submitted = false;

	// The time limit chosen on the exam page, read once on mount. The attempt
	// records it , so a resumed attempt keeps the limit it started with.
	let chosenDuration = $state<number | null>(null);
	const configuredDuration = $derived(chosenDuration ?? data.exam.durationMinutes);

	const total = $derived(attempt?.questions.length ?? data.exam.questionCount);
	const currentIndex = $derived(attempt?.currentIndex ?? 0);
	const question = $derived(attempt ? attempt.questions[currentIndex] : null);
	const selectedOptionId = $derived(
		attempt && question ? (attempt.answers[question.id] ?? null) : null
	);
	const flagged = $derived(attempt && question ? Boolean(attempt.flags[question.id]) : false);

	nav.goTo = goTo;
	nav.onReview = () => (reviewOpen = true);

	// The footers Previous/Next read these, so keep them in step with the page.
	$effect(() => {
		nav.currentIndex = currentIndex;
		nav.total = attempt?.questions.length ?? 0;
	});

	onMount(() => {
		// Browser Back opens the footer's Exit dialog. Closes the Review dialog
		// first so two modals are never stacked.
		const handleExitRequest = () => {
			if (!reviewOpen) return;
			reviewOpen = false;
		};

		window.addEventListener('mocks:attempt-close-review', handleExitRequest);

		chosenDuration = readExamDuration(data.exam.slug);
		const stored = readAttempt(data.exam.slug);

		if (stored) {
			attempt = stored;
			loading = false;
			startTimer();
			void focusHeading();
		} else {
			void loadQuestions();
		}

		return () => {
			window.removeEventListener('mocks:attempt-close-review', handleExitRequest);
			timer?.stop();
		};
	});

	function startTimer() {
		if (!attempt || timer) return;

		timer = new ExamTimerSession({
			durationMinutes: attempt.durationMinutes ?? configuredDuration,
			examSlug: data.exam.slug,
			running: true,
			onTimeUp: handleTimeUp
		});
		timer.start();
	}

	async function loadQuestions() {
		loading = true;
		errorMessage = '';

		try {
			const response = await fetch(questionsEndpoint, {
				headers: { accept: 'application/json' }
			});

			if (!response.ok) {
				errorMessage =
					response.status === 409
						? 'This exam is not ready yet. Its question bank may still be in review.'
						: 'The exam questions could not be loaded. Check your connection and try again.';
				return;
			}

			const payload = (await response.json()) as { questions?: AttemptQuestion[] };

			if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
				errorMessage = 'The exam questions could not be loaded. Please try again.';
				return;
			}

			attempt = createAttempt(data.exam.slug, payload.questions, configuredDuration);
			writeAttempt(attempt);
			// Show the opening countdown before the timer starts, so the three
			// seconds are not taken out of the exam limit.
			nav.countingDown = true;
		} catch {
			errorMessage = 'The exam questions could not be loaded. Check your connection and try again.';
		} finally {
			loading = false;
		}
	}

	function handleCountdownComplete() {
		nav.countingDown = false;
		startTimer();
		void focusHeading();
	}

	async function focusHeading() {
		await tick();
		requestAnimationFrame(() => document.getElementById('question-heading')?.focus());
	}

	function persist() {
		if (attempt) writeAttempt(attempt);
	}

	function selectOption(optionId: string) {
		if (!attempt || !question) return;

		attempt.answers[question.id] = optionId;
		persist();
	}

	function clearAnswer() {
		if (!attempt || !question || !attempt.answers[question.id]) return;

		delete attempt.answers[question.id];
		persist();
		announcement = `Answer cleared. Question ${currentIndex + 1} is now unanswered.`;
		// The Clear button unmounts with the selection, so move focus to the stem.
		void focusHeading();
	}

	function toggleFlag() {
		if (!attempt || !question) return;

		const nowFlagged = !attempt.flags[question.id];

		if (nowFlagged) {
			attempt.flags[question.id] = true;
		} else {
			delete attempt.flags[question.id];
		}

		persist();
		announcement = nowFlagged
			? `Question ${currentIndex + 1} flagged for review.`
			: `Flag removed from question ${currentIndex + 1}.`;
	}

	function goTo(index: number) {
		if (!attempt) return;

		const nextIndex = Math.min(Math.max(index, 0), attempt.questions.length - 1);
		if (nextIndex === attempt.currentIndex) return;

		attempt.currentIndex = nextIndex;
		persist();
		void focusHeading();
	}

	function handleNext() {
		if (!attempt) return;

		if (currentIndex >= attempt.questions.length - 1) {
			requestSubmit();
			return;
		}

		goTo(currentIndex + 1);
	}

	function requestExit() {
		window.dispatchEvent(new Event('mocks:attempt-open-exit'));
	}

	function requestSubmit() {
		window.dispatchEvent(new Event('mocks:attempt-open-submit'));
	}

	function handleReviewOpenChange(open: boolean) {
		reviewOpen = open;

		if (!open) {
			nav.focusReview();
		}
	}

	function handleReviewSelect(index: number) {
		reviewOpen = false;
		goTo(index);
		void focusHeading();
	}

	function handleTimeUp() {
		if (submitted) return;

		submitted = true;
		announcement = 'Time is up. Submitting your answers.';
		clearExamTimer(data.exam.slug);
		void goto(resultsHref);
	}
</script>

<Seo title="Mock {data.exam.title} exam attempt" index={false} />

<div class="flex min-h-dvh flex-col">
	{#if attempt && !nav.countingDown}
		<SessionHeader brand>
			{#snippet leading()}
				<p
					lang={data.exam.contentLocale}
					class="min-w-0 flex-1 truncate text-sm font-semibold text-on-surface"
				>
					<ExamTitle title={data.exam.title} />
				</p>
			{/snippet}

			{#snippet actions()}
				{#if timer}
					<ExamTimer session={timer} />
					<SessionMenu session={timer} onSubmit={requestSubmit} onExit={requestExit} />
				{/if}
			{/snippet}
		</SessionHeader>
	{:else if !attempt && !nav.countingDown}
		<SessionHeader brand={false} title="Loading questions…" />
	{/if}

	<p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

	<main
		id="main-content"
		tabindex="-1"
		class="oxy-focus mx-auto flex w-full max-w-8xl flex-1 items-center justify-center rounded px-4 sm:px-6 {nav.countingDown
			? 'py-10'
			: 'mt-2 mb-15.5 py-8 pb-28 lg:pt-12'}"
	>
		{#if nav.countingDown}
			<StartCountdown onComplete={handleCountdownComplete} />
		{:else if loading}
			<p role="status" class="text-medium self-center text-on-surface">
				<span class="inline-flex items-center gap-2">
					<IconLoadQuestion class="size-4 text-dark" aria-hidden="true" />Finding your exam
					questions…
				</span>
			</p>
		{:else if errorMessage}
			<div
				role="alert"
				class="h-fit w-full max-w-xl rounded border-2 border-on-surface-muted bg-surface-accent p-5"
			>
				<h1 class="text-lg font-bold">The exam could not start</h1>
				<p class="mt-2 text-sm leading-relaxed text-on-surface-muted">{errorMessage}</p>
				<Button type="button" class="mt-4" onclick={loadQuestions}>Try again</Button>
			</div>
		{:else if attempt && question}
			<QuestionPlayer
				{question}
				number={currentIndex + 1}
				{total}
				{selectedOptionId}
				{flagged}
				isLast={currentIndex === total - 1}
				onselect={selectOption}
				onnext={handleNext}
				onflag={toggleFlag}
				onclear={clearAnswer}
			/>
		{/if}
	</main>
</div>

{#if attempt}
	<ExamReviewDialog
		open={reviewOpen}
		onOpenChange={handleReviewOpenChange}
		questions={attempt.questions}
		answers={attempt.answers}
		flags={attempt.flags}
		{currentIndex}
		onselect={handleReviewSelect}
	/>
{/if}
