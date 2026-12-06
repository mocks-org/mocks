import { test, expect, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import axe, { type Result } from 'axe-core';

/**
 * Automated accessibility gate for pull requests into `main`.
 *
 * A green run means "no machine-detectable violations". It does not replace the
 * manual keyboard, screen-reader, zoom, forced-colors, and reduced-motion
 * checks.
 *
 * Tags: axe has no `wcag21aaa` or `wcag22aaaa`. Unknown tags are silently
 * ignored, so the only AAA tag is `wcag2aaa`. The guard test at the bottom
 * fails if the AAA rules stop running.
 */
const AXE_TAGS = [
	'wcag2a',
	'wcag2aa',
	'wcag2aaa',
	'wcag21a',
	'wcag21aa',
	'wcag22aa',
	'best-practice'
];

/**
 * Every rule axe currently tags `wcag2aaa`, read from axe's metadata so a
 * renamed or newly added AAA rule fails the guard instead of dropping.
 * `wcag21aaa`/`wcag22aaa` do not exist, so this is the whole AAA
 * surface axe can evaluate.
 */
const AAA_RULES = axe
	.getRules()
	.filter((rule) => rule.tags.includes('wcag2aaa'))
	.map((rule) => rule.ruleId);

/** Rules that must be evaluated (pass, fail, incomplete, or inapplicable). */
const REQUIRED_RULES = ['color-contrast', ...AAA_RULES];

const VIEWPORTS = [
	{ name: 'mobile 320', width: 320, height: 800 },
	{ name: 'desktop 1280', width: 1280, height: 900 }
];

/**
 * A fixed practice session injected before navigation, so the summary page
 * renders its review instead of the empty "no session found" state. It is not
 * read from the bank on purpose. The page itself needs no server round trip.
 */
const PRACTICE_SUMMARY_SESSION = {
	examSlug: 'cpacc-demo',
	startedAt: Date.now(),
	currentIndex: 0,
	questions: [
		{
			id: 'e2e-practice-summary-0001',
			moduleId: 'general',
			type: 'single',
			stem: 'Accessibility only concerns people who use screen readers.',
			options: [
				{
					id: 'true',
					text: 'True',
					shortLabel: 'True',
					rationale: 'Accessibility is much broader than screen-reader use.',
					isCorrect: false
				},
				{
					id: 'false',
					text: 'False',
					shortLabel: 'False',
					rationale: 'Correct: accessibility covers many disabilities and situations.',
					isCorrect: true
				}
			],
			explanation:
				'Accessibility covers a wide range of disabilities and situations, including low vision, hearing, motor, cognitive, and temporary or situational limitations.',
			references: [
				{
					kind: 'web',
					title: 'Demo reference: who accessibility helps',
					url: 'https://example.org/demo/audiences'
				}
			]
		},
		{
			id: 'e2e-practice-summary-0002',
			moduleId: 'general',
			type: 'single',
			stem: 'Descriptive link text helps screen-reader users understand a link out of context.',
			options: [
				{
					id: 'true',
					text: 'True',
					shortLabel: 'True',
					rationale: 'Correct: descriptive text stays meaningful in a list of links.',
					isCorrect: true
				},
				{
					id: 'false',
					text: 'False',
					shortLabel: 'False',
					rationale: 'Link text is often read out of context, so it has to stand alone.',
					isCorrect: false
				}
			],
			explanation:
				'Screen-reader users often navigate by link list, where each link is read alone.',
			references: [
				{
					kind: 'web',
					title: 'Demo reference: link purpose',
					url: 'https://example.org/demo/links'
				}
			]
		},
		{
			id: 'e2e-practice-summary-0003',
			moduleId: 'general',
			type: 'single',
			stem: 'Good colour contrast benefits only people with low vision.',
			options: [
				{
					id: 'true',
					text: 'True',
					shortLabel: 'True',
					rationale: 'Contrast also helps sighted users in bright or glare-heavy environments.',
					isCorrect: false
				},
				{
					id: 'false',
					text: 'False',
					shortLabel: 'False',
					rationale: 'Correct: contrast helps many people in many situations.',
					isCorrect: true
				}
			],
			explanation:
				'Contrast benefits people with low vision and sighted users in poor lighting, glare, or on low-quality screens.',
			references: [
				{
					kind: 'web',
					title: 'Demo reference: contrast benefits',
					url: 'https://example.org/demo/contrast'
				}
			]
		}
	],
	// One checked answer is correct, one is wrong, and the third is skipped.
	answers: {
		'e2e-practice-summary-0001': 'false',
		'e2e-practice-summary-0002': 'false'
	}
};

type Seed = 'practice-summary';

/** Installs the fixture before the summary page reads sessionStorage on mount. */
async function seedPracticeSummary(page: Page) {
	await page.addInitScript((session) => {
		window.sessionStorage.setItem('mocks:practice:v1:cpacc-demo', JSON.stringify(session));
	}, PRACTICE_SUMMARY_SESSION);
}

interface ScanTarget {
	name: string;
	path: string;
	/** Selector that only matches once client-side data has rendered. */
	ready?: string;
	seed?: Seed;
	/**
	 * Puts the page into the state being scanned (open a dialog, reveal feedback,
	 * expand a result). Runs after `ready` and before the scan.
	 */
	prepare?: (page: Page) => Promise<void>;
}

/**
 * Waits for finite CSS transitions and animations to finish before scanning.
 * axe samples computed colours once, so scanning mid-transition reports
 * contrast ratios that never exist in the settled UI. The results filters fade
 * between light-on-dark and dark-on-light, and dialogs fade in.
 */
async function settleAnimations(page: Page) {
	await page.evaluate(async () => {
		const finite = document.getAnimations().filter((animation) => {
			const endTime = (animation.effect as KeyframeEffect | null)?.getComputedTiming().endTime;
			return typeof endTime === 'number' && Number.isFinite(endTime);
		});

		await Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
	});
}

const TARGETS: ScanTarget[] = [
	{ name: 'home', path: '/' },
	{ name: 'about', path: '/about' },
	{ name: 'accessibility statement', path: '/accessibility' },
	{ name: 'site map', path: '/site-map' },
	// The exam page is the entry point to the timed flow. The attempt is not
	// scanned here because it depends on a live session and opens with a countdown.
	{ name: 'exam page', path: '/portal/cpacc-demo' },
	// The practice player loads its session from the demo practice bank, then
	// reveals the checked-answer feedback.
	{
		name: 'practice question',
		path: '/portal/cpacc-demo/practice',
		ready: '#question-heading',
		prepare: async (page) => {
			await page.locator('input[name="answer"]').first().check({ force: true });
			await page.getByRole('button', { name: 'Check answer' }).click();
			await page.locator('#practice-feedback').waitFor({ state: 'visible' });
		}
	},
	// The summary needs a stored session, and the first review panel is opened
	// so its explanation, options, and sources are scanned too.
	{
		name: 'practice summary',
		path: '/portal/cpacc-demo/practice/summary',
		ready: '#summary-heading',
		seed: 'practice-summary',
		prepare: async (page) => {
			await page.locator('details summary').first().click();
			await page.locator('details[open]').first().waitFor({ state: 'visible' });
		}
	},
	// The authoring tool uses the same bar without sticky positioning.
	{ name: 'authoring tool', path: '/author' }
];

function formatResults(results: Result[]): string {
	return results
		.map((result) => {
			const nodes = result.nodes
				.map((node) => `    ${node.target.join(' ')}\n      ${node.failureSummary ?? ''}`)
				.join('\n');

			return `${result.id} (${result.impact ?? 'n/a'}): ${result.help}\n  ${result.helpUrl}\n${nodes}`;
		})
		.join('\n\n');
}

/**
 * "Incomplete" means axe could not decide (for example, text over an image or
 * gradient). These never fail the gate, so attach them to the report and add an
 * annotation so they are visible and reviewable in the PR.
 */
async function reportIncomplete(testInfo: TestInfo, label: string, incomplete: Result[]) {
	if (incomplete.length === 0) return;

	testInfo.annotations.push({
		type: 'axe-incomplete',
		description: `${label}: ${incomplete.map((r) => r.id).join(', ')}`
	});

	await testInfo.attach('axe-incomplete.txt', {
		body: formatResults(incomplete),
		contentType: 'text/plain'
	});
}

for (const viewport of VIEWPORTS) {
	for (const target of TARGETS) {
		const label = `${target.name} — ${viewport.name}`;

		test(label, async ({ page }, testInfo) => {
			await page.setViewportSize({ width: viewport.width, height: viewport.height });

			if (target.seed === 'practice-summary') {
				await seedPracticeSummary(page);
			}

			await page.goto(target.path);

			if (target.ready) {
				await page.locator(target.ready).first().waitFor({ state: 'visible' });
			}

			await expect(page.locator('body')).toBeVisible();

			if (target.prepare) {
				await target.prepare(page);
			}

			await settleAnimations(page);

			const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

			await reportIncomplete(testInfo, label, results.incomplete);

			expect(
				results.violations,
				`axe violations on ${label}:\n\n${formatResults(results.violations)}`
			).toEqual([]);
		});
	}
}

/**
 * Guard: proves the gate actually evaluates the rules it claims to. If a tag is
 * misspelled or axe renames a rule, this fails instead of passing silently.
 */
test('axe gate evaluates the required rules', async ({ page }) => {
	// A future axe that drops the `wcag2aaa` tag would leave REQUIRED_RULES with
	// only `color-contrast` and quietly weaken the gate.
	expect(AAA_RULES.length, 'axe no longer tags any rule as wcag2aaa.').toBeGreaterThan(0);

	await page.goto('/');
	await expect(page.locator('body')).toBeVisible();

	const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

	const evaluated = new Set(
		[...results.passes, ...results.violations, ...results.incomplete, ...results.inapplicable].map(
			(rule) => rule.id
		)
	);

	for (const rule of REQUIRED_RULES) {
		expect(evaluated, `axe did not evaluate "${rule}". Check AXE_TAGS.`).toContain(rule);
	}
});
