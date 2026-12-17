// Verify both the scoped credential and the PostgREST connection before promotion.
// No real IP, mail delivery or provider API request is involved.
import {randomUUID} from 'node:crypto'
import {windowAllowed} from './api-window.mjs'
if(process.env.VERCEL_ENV==='production'||process.env.API_WINDOW_KEY){
 if(!process.env.API_WINDOW_KEY)throw Error('Missing production window key')
 const synthetic='deployment-check-'+randomUUID()
 const expected=[true]
 for(const outcome of expected){
   const allowed=await windowAllowed(synthetic,'catalog')
   if(allowed!==outcome)throw Error('Counter validation failed, check scope and Supabase connectivity')
 }
 console.log('Shared counter validation passed')
}
