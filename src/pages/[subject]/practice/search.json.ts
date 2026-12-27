// Every practice question's words as plain text, for the "Find a question" box on the practice
// page (lib/practice/search.ts). Fetched the first time a student types in it, not with the page.
import type { APIRoute } from 'astro';
import { getQuestions, subjectPaths } from '../../../lib/content';
import { searchEntry } from '../../../lib/practice/build';

export const getStaticPaths = subjectPaths;

export const GET: APIRoute = async ({ params }) => {
  const body = await Promise.all((await getQuestions(params.subject!)).map(searchEntry));
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};
