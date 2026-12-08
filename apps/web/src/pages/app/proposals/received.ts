import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ redirect }) => redirect('/app/proposals?tab=received', 301);
