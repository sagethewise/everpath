import test from 'node:test';
import assert from 'node:assert/strict';
import {safeMediaUrl} from '../src/lib/safe-url.mjs';
test('media URLs preserve local assets and HTTPS provider images',()=>{
 for(const url of ['/atlas/map.png','/icons/item.webp','https://render.worldofwarcraft.com/us/icons/56/test.jpg','https://foreverdb.net/images/item.png?size=64'])assert.equal(safeMediaUrl(url),url);
});
test('media URLs reject executable, ambiguous, credentialed and malformed sources',()=>{
 for(const url of [null,undefined,1,{},'', 'javascript:alert(1)','data:image/svg+xml,<svg/>','blob:https://example.com/id','http://example.com/x.png','//example.com/x.png','/\\example.com/x.png','https://user:pass@example.com/x.png','https://example.com:8443/x.png','https:example.com/x.png',' https://example.com/x.png','https://example.com/a\nb.png','https://','a.png','/'.repeat(4097)])assert.equal(safeMediaUrl(url),undefined,String(url));
});
