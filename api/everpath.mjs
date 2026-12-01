import {createServerHandler} from '../scripts/server-handler.mjs';
const handle=createServerHandler();
export const GET=handle;
export const HEAD=handle;
export const POST=handle;
export const OPTIONS=handle;
