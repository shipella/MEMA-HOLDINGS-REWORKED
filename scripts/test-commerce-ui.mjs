// Isolated UI-fixture server. No database authentication or persistence is claimed.
import { spawn } from "node:child_process"
import { randomBytes } from "node:crypto"
import { setTimeout } from "node:timers/promises"
const secret=randomBytes(48).toString("hex"), port="3001"
const server=spawn(process.execPath,["server.cjs"],{env:{...process.env,PORT:port,AUTH_SECRET:secret,CATALOGUE_PREVIEW:"true",MEMA_CRM_UI_FIXTURES:"true"},stdio:["ignore","pipe","pipe"]})
let serverError=""
server.stderr.on("data",chunk=>{serverError+=String(chunk).slice(0,1000)})
try{
  let ready=false
  for(let attempt=0;attempt<60;attempt++){
    if(server.exitCode!==null)throw new Error("UI-fixture server exited before becoming ready.")
    try{if((await fetch(`http://localhost:${port}/crm/login`)).ok){ready=true;break}}catch{}
    await setTimeout(500)
  }
  if(!ready)throw new Error("UI-fixture server did not become ready.")
  const runner=spawn(process.execPath,["node_modules/@playwright/test/cli.js","test","e2e/commerce-admin-fixtures.spec.ts","--output",".cache/commerce-ui-results"],{env:{...process.env,TEST_BASE_URL:`http://localhost:${port}`,TEST_CRM_AUTH_SECRET:secret},stdio:"inherit"})
  const code=await new Promise(resolve=>runner.on("exit",resolve))
  process.exitCode=code||0
}catch(e){console.error(e.message);process.exitCode=1}
finally{server.kill()}
