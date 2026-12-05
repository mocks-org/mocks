<script lang="ts">
	import { NavigationMenu } from 'bits-ui';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { guides } from '#lib/settings/guides';
	import { site, type SiteHeaderExam, type SiteNavLink } from '#lib/settings/site';
	import { cn } from '#lib/utils/cn';
	import IconChevronDown from '~icons/oxy/chevron-down';

	type Props = {
		class?: string;
	};

	let { class: className }: Props = $props();

	type ExamPath = '' | '/practice' | '/start';

	type NavItem = {
		label: string;
		description?: string;
		href: string;
		active: boolean;
	};

	type NavColumn = {
		heading: string;
		items: NavItem[];
	};

	const navLabel = $derived(`${site.name} header links`);

	/** `resolve()` is overloaded per route id, so static ids are narrowed as `NavLinks` does. */
	const hrefFor = (id: SiteNavLink['id']) => resolve(id as '/(site)');

	const examRouteId = (path: ExamPath) =>
		path === '' ? '/portal/[exam]' : `/portal/[exam]${path}`;

	const isExamCurrent = (exam: SiteHeaderExam, path: ExamPath) =>
		page.route.id === examRouteId(path) && page.params.exam === exam.slug;

	function examHref(exam: SiteHeaderExam, path: ExamPath): string {
		switch (path) {
			case '':
				return resolve('/portal/[exam]', { exam: exam.slug });
			case '/practice':
				return resolve('/portal/[exam]/practice', { exam: exam.slug });
			case '/start':
				return resolve('/portal/[exam]/start', { exam: exam.slug });
		}
	}

	/**
	 * One dropdown per configured exam. The guide column fills itself from
	 * `guides.ts`, so publishing a guide never needs a header edit.
	 */
	const menus = $derived(
		site.headerExams.map((exam: SiteHeaderExam) => {
			const examItems: NavItem[] = [
				{
					label: 'Mock exam',
					description: 'Timed, with results at the end.',
					href: examHref(exam, ''),
					active: isExamCurrent(exam, '')
				}
			];

			if (exam.practice !== false) {
				examItems.push({
					label: 'Practice',
					description: 'Untimed, with feedback as you go.',
					href: examHref(exam, '/practice'),
					active: isExamCurrent(exam, '/practice')
				});
			}

			const guideItems: NavItem[] = guides
				.filter((guide) => guide.exam === exam.slug)
				.map((guide) => ({
					label: guide.title,
					description: guide.description,
					href: resolve(guide.routeId as '/(site)'),
					active: page.route.id === guide.routeId
				}));

			const columns: NavColumn[] = [{ heading: 'Exam', items: examItems }];
			if (guideItems.length > 0) columns.push({ heading: 'Guides', items: guideItems });

			const active = columns.some((column) => column.items.some((item) => item.active));

			return { exam, columns, active };
		})
	);

	const triggerClass =
		'oxy-focus group flex min-h-11 min-w-11 items-center gap-1 rounded text-sm font-semibold text-dark transition-colors hover:underline hover:decoration-2 hover:underline-offset-4 px-px justify-center';
	const linkClass =
		'oxy-focus flex min-h-11 min-w-11 items-center rounded text-sm font-semibold text-dark transition-colors hover:underline hover:decoration-2 hover:underline-offset-4 aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4 justify-center px-px';
</script>

<NavigationMenu.Root aria-label={navLabel} class={cn('relative flex', className)}>
	<NavigationMenu.List class="flex flex-wrap gap-4">
		{#each menus as { exam, columns, active } (exam.slug)}
			<NavigationMenu.Item>
				<NavigationMenu.Trigger
					class={cn(triggerClass, active && 'underline decoration-2 underline-offset-4')}
				>
					{exam.label}
					<IconChevronDown
						class="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
						aria-hidden="true"
					/>
				</NavigationMenu.Trigger>
				<NavigationMenu.Content
					forceMount
					class="absolute top-full right-0 z-50 mt-2 max-h-[calc(100dvh-6rem)] w-[min(90vw,34rem)] overflow-y-auto rounded-lg border-2 border-on-surface-muted bg-light p-5 shadow-lg data-[state=closed]:hidden"
				>
					<div class="grid gap-6 sm:grid-cols-2">
						{#each columns as column (column.heading)}
							<div>
								<p
									class="font-mono text-[11px] font-bold tracking-wider text-on-surface-muted uppercase"
								>
									{column.heading}
								</p>
								<ul class="mt-2 space-y-1">
									{#each column.items as item (item.href)}
										<li>
											<NavigationMenu.Link
												href={item.href}
												active={item.active}
												class="oxy-focus -mx-2 block rounded px-2 py-2 transition-colors hover:bg-surface-accent aria-[current=page]:bg-surface-accent"
											>
												<span class="block text-sm font-semibold text-dark">{item.label}</span>
												{#if item.description}
													<span class="mt-0.5 block text-xs leading-relaxed text-on-surface-muted">
														{item.description}
													</span>
												{/if}
											</NavigationMenu.Link>
										</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		{/each}

		{#each site.headerLinks as link (link.id)}
			<NavigationMenu.Item>
				<NavigationMenu.Link
					href={hrefFor(link.id)}
					active={page.route.id === link.id}
					class={linkClass}
				>
					{link.label}
				</NavigationMenu.Link>
			</NavigationMenu.Item>
		{/each}
	</NavigationMenu.List>
</NavigationMenu.Root>
