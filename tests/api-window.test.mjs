import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAllowed} from '../scripts/api-window.mjs'
const env={API_WINDOW_KEY:'a'.repeat(64),NEXT_PUBLIC_SUPABASE_URL:'https://example.com',NEXT_PUBLIC_SUPABASE_ANON_KEY:'anon',VERCEL_ENV:'preview'}
test('window keeps raw addresses private and separates outages from denials',async()=>{
 const ip='192.0.2.1'
 for(const decision of [true,false,null]){
  const actual=await windowAllowed(ip,'catalog',env,async(url,opts)=>{
   assert(!opts.body.includes(ip))
   assert.equal(JSON.parse(opts.body).p_scope,'catalog-preview')
   return Response.json(decision)
  })
  assert.equal(actual,decision)
 }
 assert.equal(await windowAllowed(ip,'catalog',env,()=>{throw Error()}),null)
})
