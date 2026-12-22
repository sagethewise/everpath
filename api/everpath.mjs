import {createServerHandler} from '../scripts/server-handler.mjs';
import {createRecordPages} from '../scripts/record-pages.mjs';
const handle=createServerHandler(),recordPage=createRecordPages();
const read=request=>new URL(request.url).searchParams.has('page')?recordPage(request):handle(request);
export const GET=read;
export const HEAD=read;
export const POST=handle;
export const OPTIONS=handle;
