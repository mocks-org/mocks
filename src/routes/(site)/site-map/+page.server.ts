import { env } from 'cloudflare:workers';
import { getBankRepository } from '#lib/server/repositories';
import type { PageServerLoad } from './$types';

/**
 * The site map is the second way to reach every page (WCAG 2.2 SC 2.4.5), so it
 * reads the exams from D1 rather than from a hand-written list. Installing a
 * pack and seeding the database adds its exam page and attempt link here.
 */
export const load: PageServerLoad = async ({ platform }) => {
	const repository = getBankRepository(platform?.env.DB ?? env.DB);
	const exams = await repository.listExams();

	return {
		exams: exams.map(({ slug, title, provider }) => ({ slug, title, provider }))
	};
};
