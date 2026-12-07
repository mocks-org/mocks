import type { RouteId } from '$app/types';
// Icons (change logo here)
import Logo from '~icons/oxy/logo';

/** A link to a route inside the site. `id` must match a route that exists. */
export type SiteNavLink = {
	/** Route id, including the route group, for example `/(site)/about`. */
	id: RouteId;
	label: string;
};

/**
 * An exam dropdown in the header. The menu is built from the exam page, its
 * practice mode and every guide whose `exam` matches the slug, so adding a
 * guide to `guides.ts` adds it to the menu wihtout touching this file
 */
export type SiteHeaderExam = {
	/** Exam slug, for example `cpacc`. */
	slug: string;
	/** Trigger text, for example `CPACC`. */
	label: string;
	/** Show the Practice link. Set false when the exam has no practice bank. */
	practice?: boolean;
};

/** A link that leaves the site. */
export type SiteExternalLink = {
	label: string;
	href: string;
	/** Optional text shown before the link, for example `Code:`. */
	prefix?: string;
};

/** A public profile shown beside the licence links in the footer. */
export type SiteSocialLink = {
	label: string;
	href: string;
};

/**
 * Brand, navigation, copy, and default metadata for the site.
 *
 * This is the file a template user edits to rebrand the deployment. The header,
 * footer, document head, homepage, and authoring defaults all read from here,
 * so changing the name once updates every place it appears.
 */
export const site = {
	/** Brand name */
	name: 'Mocks',

	/** Short phrase used when a page has no title of its own. */
	tagline: 'Unofficial practice exams',

	/** Default `<meta name="description">` and `og:description`. */
	description:
		'Free, unofficial practice exams for professional certifications, with instant results and no sign-up.',

	/**
	 * Public origin, used for canonical and Open Graph URLs. Set this to the
	 * deployed domain. It must not include a trailing slash.
	 */
	url: 'https://mocks.oxypteros.com',

	/**
	 * Fallback `<lastmod>` for pages without a frontmatter or release date,
	 * such as the homepage and the site map. Content pages (`.svx`) take their
	 * date from frontmatter, and exam pages from the seeded pack release. Use
	 * an ISO date (`YYYY-MM-DD`); a date that is always "now" is ignored.
	 */
	contentUpdatedAt: '2026-12-04',

	/** Document language, for example `en`. */
	locale: 'en',

	/**
	 * Exam slug shown on the homepage. When it is not seeded, the homepage falls
	 * back to the first published exam so a demo-only template still renders.
	 * The bundled demo exam slug is `cpacc-demo`.
	 */
	featuredExam: 'cpacc',

	/**
	 * Spoken forms for initialisms that a speech synthesizer should read as a
	 * word rather than letter by letter, for example `{ LEED: 'leed' }`.
	 * Initialisms not listed here are spelled out (`CPACC` becomes "C P A C C").
	 */
	pronunciations: {} as Record<string, string>,

	/** Logo mark shown beside the name. Swap the import above to change it. */
	logo: Logo,

	/** First year in the footer copyright range. */
	startYear: 2026,

	headerLinks: [
		{ id: '/(site)/about', label: 'About' },
		{ id: '/(site)/site-map', label: 'Site map' }
	] as const satisfies readonly SiteNavLink[],

	/**
	 * Exam dropdowns in the header.
	 * Upstream ships none, because the demo pack is not a real exam. A fork
	 * lists the exams it installs, for example:
	 * `[{ slug: 'cpacc', label: 'CPACC' }]`
	 */
	headerExams: [] as const satisfies readonly SiteHeaderExam[],

	footerLinks: [
		{ id: '/(site)/accessibility', label: 'Accessibility' },
		{ id: '/(site)/site-map', label: 'Site map' }
	] as const satisfies readonly SiteNavLink[],

	social: [
		{ label: 'GitHub', href: 'https://github.com/mocks-org' }
	] as const satisfies readonly SiteSocialLink[],

	disclaimer:
		'Mocks is an independent, non-commercial, open-source platform. All certification names and trademarks are property of their respective owners.',

	/** Shown on exam pages, where the score could otherwise look official. */
	unofficialStatement:
		'Mocks is not affiliated with, endorsed by, or sponsored by the certification provider. Scores are practice feedback, not official results.',

	licenseLinks: [
		{
			prefix: 'Code:',
			label: 'MIT',
			href: 'https://github.com/mocks-org/mocks/blob/main/LICENSE'
		},
		{
			prefix: 'Content:',
			label: 'CC BY-SA 4.0',
			href: 'https://github.com/mocks-org/mocks-cpacc/blob/main/LICENSE'
		}
	] as const satisfies readonly SiteExternalLink[],

	credit: {
		/** Set to false to hide the author credit in the footer. */
		enabled: true
	},

	/**
	 * Homepage copy. The hero and practice blocks are structured because the
	 * practice list is rendered as a list, not as a paragraph.
	 */
	home: {
		/** Heading above the featured exam (the exam title is shown beside it) */
		heroTitle: 'Ready for a mock exam?',
		heroSubtitle: 'Free, unofficial practice built to simulate the real format.',
		startCta: 'Start a mock exam',
		infoCta: 'About the mock exam',
		sampleHeading: 'Not ready for the full exam?',
		sampleBody: 'Try one question from the practice bank and see how it feels.',
		practiceTitle: 'Practice Mode',
		practicePoints: ['No time limit.', 'Immediate feedback.', 'Loose question format.'],
		practiceCta: 'Start practicing',
		practiceUnavailable: 'Not available yet'
	}
};
