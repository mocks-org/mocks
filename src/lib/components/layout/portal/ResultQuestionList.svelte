<script lang="ts">
	import { cn } from '#lib/utils/cn';
	import {
		filterQuestions,
		type ResultQuestionStatus,
		type ResultsFilter,
		type ResultsOptionView,
		type ResultsQuestionView
	} from '#lib/utils/results-view';
	import ExternalLink from '#lib/components/ui/ExternalLink.svelte';
	import MarkdownText from '#lib/components/ui/MarkdownText.svelte';
	// Icons
	import IconChevronDown from '~icons/oxy/chevron-down';

	interface ResultsListProps {
		questions: ResultsQuestionView[];
		counts: { correct: number; incorrect: number };
	}

	let { questions, counts }: ResultsListProps = $props();

	let filter = $state<ResultsFilter>('all');
	let announcement = $state('');

	const visible = $derived(filterQuestions(questions, filter));

	const filters = $derived([
		{ value: 'all' as const, label: 'All', count: questions.length },
		{ value: 'correct' as const, label: 'Correct', count: counts.correct },
		{ value: 'incorrect' as const, label: 'Incorrect', count: counts.incorrect }
	]);

	function statusLabel(status: ResultQuestionStatus): string {
		if (status === 'correct') return 'Correct';
		if (status === 'incorrect') return 'Incorrect';
		return 'Not answered';
	}

	function statusClasses(status: ResultQuestionStatus): string {
		return cn(
			'inline-flex min-w-20 shrink-0 items-center justify-center rounded-full border px-2 py-0.5 text-xs font-bold whitespace-nowrap',
			status === 'correct'
				? 'border-on-correct-surface/40 bg-correct-surface text-on-correct-surface'
				: 'border-on-wrong-surface/40 bg-wrong-surface text-on-wrong-surface'
		);
	}

	function optionClasses(option: ResultsOptionView): string {
		return cn(
			'rounded-sm border-l-4 py-2 pr-3 pl-3',
			option.isCorrect
				? 'border-on-correct-surface bg-correct-surface'
				: option.selected
					? 'border-on-wrong-surface bg-wrong-surface'
					: 'border-surface-muted bg-surface'
		);
	}

	/**
	 * Every option states its verdict in text, not colour alone (WCAG 1.4.1),
	 * so an option nobody picked still reads "Incorrect" instead of being
	 * distinguished by color aloen.
	 */
	function optionNote(option: ResultsOptionView): string {
		if (option.selected && option.isCorrect) return 'Your answer · Correct';
		if (option.selected) return 'Your answer · Incorrect';
		if (option.isCorrect) return 'Correct answer';
		return 'Incorrect';
	}

	/** Names the rationale that follows, so it is not read as more question text. */
	function rationaleLabel(option: ResultsOptionView): string {
		return option.isCorrect ? 'Why this answer is correct: ' : 'Why this answer is incorrect: ';
	}

	function safeHref(url: string): string | null {
		return /^https?:\/\//i.test(url) ? url : null;
	}

	function panelHeadingId(questionId: string): string {
		return `review-question-${questionId}`;
	}

	/**
	 * `<summary>` is exposed as a button, so NVDA is in focus mode after the
	 * question is expanded. The arrow keys no longer read, and Tab jumps
	 * straight to the first source link. Moving focus to the panel heading
	 * hands the reading cursor back to the content that just appeared, and the
	 * panel carries the focus ring through `oxy-focus-panel` while the heading
	 * is focused. Links inside keep their own ring.
	 */
	function focusPanelHeading(event: Event, question: ResultsQuestionView) {
		const details = event.currentTarget as HTMLDetailsElement;
		if (!details.open) return;
		document.getElementById(panelHeadingId(question.id))?.focus();
	}

	function setFilter(next: ResultsFilter) {
		filter = next;

		const shown = filterQuestions(questions, next).length;
		const label =
			next === 'all'
				? 'All questions'
				: next === 'correct'
					? 'Correct questions'
					: 'Incorrect questions';
		announcement = `${label}: showing ${shown} of ${questions.length}.`;
	}
</script>

<section aria-labelledby="review-heading" class="mt-12">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h2 id="review-heading" class="text-lg font-bold">Question review</h2>
			<p class="mt-1 max-w-prose text-sm text-on-surface-muted">
				Press <kbd class="font-semibold text-black">Enter</kbd> on a question to open the
				explanation, the answer options and the sources. Escape (<kbd
					class="font-semibold text-black"
				>
					ESC
				</kbd>) closes an open question. When nothing is open, Escape (<kbd
					class="font-semibold text-black"
				>
					ESC
				</kbd>) it moves to Back to top.
			</p>
		</div>

		<div role="group" aria-label="Filter questions" class="flex flex-wrap gap-2">
			{#each filters as option (option.value)}
				<button
					type="button"
					class={cn(
						'oxy-focus inline-flex min-h-11 items-center rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors duration-200',
						filter === option.value
							? 'border-dark bg-dark text-light'
							: 'border-on-surface-muted bg-surface-accent text-on-surface hover:bg-surface'
					)}
					aria-pressed={filter === option.value}
					onclick={() => setFilter(option.value)}
				>
					{option.label}
					<span class="font-mono tabular-nums">({option.count})</span>
				</button>
			{/each}
		</div>
	</div>

	<p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

	{#if visible.length === 0}
		<p
			class="mt-5 rounded border border-surface-muted bg-surface-accent p-4 text-sm text-on-surface-muted"
		>
			{filter === 'correct' ? 'No correct answers.' : 'No incorrect or unanswered questions.'}
		</p>
	{:else}
		<ol class="mt-5 space-y-2">
			{#each visible as question (question.id)}
				<li>
					<details
						class="group rounded border border-on-surface-muted bg-surface-accent open:border-2 open:border-dark"
						ontoggle={(event) => focusPanelHeading(event, question)}
					>
						<summary
							class="oxy-focus flex cursor-pointer list-none flex-wrap items-start gap-x-3 gap-y-1.5 rounded p-3 [&::-webkit-details-marker]:hidden"
						>
							<span class={statusClasses(question.status)}>{statusLabel(question.status)}</span>
							<span
								class="mt-0.5 shrink-0 font-mono text-xs font-bold text-on-surface-muted tabular-nums"
							>
								<span class="sr-only">Question </span>{question.number}
							</span>
							<span
								class="line-clamp-2 min-w-0 flex-1 basis-48 text-sm leading-snug font-medium text-on-surface group-open:line-clamp-none"
							>
								<MarkdownText text={question.stem} />
							</span>
							<IconChevronDown
								class="mt-0.5 size-4 shrink-0 text-on-surface-muted transition-transform duration-200 group-open:rotate-180"
								aria-hidden="true"
							/>
						</summary>

						<div class="oxy-focus-panel border-t border-surface-muted px-3 py-3 sm:px-4">
							<!--
								Focus target for the disclosure, it names the question that just 
								opened, and it gives heading navigation a stop per question. 
								scroll-mt clears the sticky session bar.
							-->
							<h3
								id={panelHeadingId(question.id)}
								tabindex="-1"
								class="oxy-focus-panel-heading sr-only scroll-mt-24"
							>
								Question {question.number}, {statusLabel(question.status).toLowerCase()}
							</h3>

							<p class="text-sm leading-relaxed">
								{#if question.status === 'correct'}
									You chose <strong class="font-semibold">{question.selectedShortLabel}</strong>.
								{:else if question.status === 'incorrect'}
									You chose <strong class="font-semibold">{question.selectedShortLabel}</strong>.
									The correct answer is
									<strong class="font-semibold">{question.correctShortLabel}</strong>.
								{:else}
									You did not answer. The correct answer is
									<strong class="font-semibold">{question.correctShortLabel}</strong>.
								{/if}
							</p>

							<h4 class="mt-4 text-xs font-bold tracking-wide text-on-surface-muted uppercase">
								Explanation
							</h4>

							<p class="mt-1 text-sm leading-relaxed text-on-surface-muted">
								<MarkdownText text={question.explanation} />
							</p>

							<h4 class="mt-4 text-xs font-bold tracking-wide text-on-surface-muted uppercase">
								Answer options
							</h4>

							<ul class="mt-2 space-y-2">
								{#each question.options as option (option.id)}
									<li class={optionClasses(option)}>
										<div class="flex items-start gap-2">
											<span
												class="mt-0.5 font-mono text-xs font-bold text-on-surface-muted tabular-nums"
												aria-hidden="true"
											>
												{option.number}.
											</span>
											<MarkdownText
												text={option.text}
												class="min-w-0 flex-1 text-sm leading-snug"
											/>
										</div>

										<p
											class={cn(
												'mt-1 text-xs font-bold',
												option.isCorrect ? 'text-on-correct-surface' : 'text-on-wrong-surface'
											)}
										>
											{optionNote(option)}
										</p>

										<p class="mt-1 text-xs leading-relaxed text-on-surface-muted">
											<span class="sr-only">{rationaleLabel(option)}</span>
											<MarkdownText text={option.rationale} />
										</p>
									</li>
								{/each}
							</ul>

							{#if question.references.length > 0}
								<h4 class="mt-4 text-xs font-bold tracking-wide text-on-surface-muted uppercase">
									Sources
								</h4>

								<ul class="mt-1 space-y-1 text-xs leading-relaxed text-on-surface-muted">
									{#each question.references as reference, index (index)}
										{@const href = reference.url ? safeHref(reference.url) : null}
										<li>
											{#if href}
												<ExternalLink {href} iconClass="size-[0.95em]">
													{reference.title}
												</ExternalLink>
											{:else}
												{reference.title}
											{/if}
											{#if reference.author || reference.year}
												<span>
													— {[reference.author, reference.year].filter(Boolean).join(', ')}
												</span>
											{/if}
											{#if reference.note}
												<span>— {reference.note}</span>
											{/if}
										</li>
									{/each}
								</ul>
							{/if}

							<p class="mt-4 font-mono text-xs text-on-surface-muted">
								Question ID: <span class="select-all">{question.id}</span>
							</p>
						</div>
					</details>
				</li>
			{/each}
		</ol>
	{/if}
</section>
