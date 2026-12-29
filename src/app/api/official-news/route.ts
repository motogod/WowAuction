import {readIssues} from '@/lib/news-cache';
export const dynamic='force-dynamic';
export async function GET(){
 return Response.json((await readIssues()).map(({date,source,copy})=>({date,source,copy})),{headers:{'Cache-Control':'no-store'}});
}
