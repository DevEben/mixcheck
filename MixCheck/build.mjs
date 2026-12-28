import {resolve} from 'node:path'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const save=(path,data)=>fs.writeFileSync(path,JSON.stringify(data,null,2)+'\n')
fs.mkdirSync('work',{recursive:true})
save('work/box.json',{output:resolve('work/build'),grokHome:resolve('work/home'),agentId:'box',autoRebuild:false,scopes:{files:{roots:[resolve('cards')]},skills:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}}})
execFileSync(process.execPath,['node_modules/@knolo/box/bin/knolo-box.mjs','build','--config',resolve('work/box.json')],{stdio:'inherit'})
