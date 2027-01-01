import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {readCard,compare} from './engine.mjs'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {checkClaim} from './claims.mjs'
const args=process.argv.slice(2)
if(args.length && (args.length!==3 || args[0]!=='--claim'))
 throw Error('Usage: node replay.mjs --claim lagoon IMPROVED')
const read=p=>fs.readFileSync(p,'utf8')
const bundle=JSON.parse(read('checkout.json'))
const cli=(...args)=>JSON.parse(execFileSync(process.execPath,['node_modules/@knolo/cli/bin/knolo.mjs','receipt',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}))
const check=(kind,file='checkout.json',pack='files.v5')=>cli(kind,file,'--pack',pack)
const verified=check('verify'), cited=check('cite')
assert.equal(verified.ok,true)
assert.deepEqual(verified,JSON.parse(read('verify.json')))
assert.deepEqual(cited,JSON.parse(read('citation.json')))
assert.deepEqual(bundle.policy,JSON.parse(read('policy.json')))
if(!args.length) console.log(verified,cited)
fs.mkdirSync('work',{recursive:true})
const tmp=fs.mkdtempSync(resolve('work','run-'))
const config=join(tmp,'mcp.json')
fs.writeFileSync(config,JSON.stringify({agentId:'box',auditDir:join(tmp,'audit'),mounts:[{
 id:'files',path:resolve('files.v5'),sha256:bundle.pack.byteSha256,stateRoot:bundle.pack.stateRoot,
 policyPath:resolve('policy.json'),agents:['box'],principal:'box:reader'}]}))
const client=new Client({name:'mixcheck',version:'1.0.0'})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('node_modules/@knolo/mcp/bin/knolo-mcp.mjs'),'--config',config]}))
 async function call(name,args){
  const r=await client.callTool({name,arguments:args})
  if(r.isError) throw Error(r.content[0].text)
  return r.structuredContent
 }
 const result=await call('knolo_search',{query:'checkout'})
 assert.equal(result.receipts[0].resultRoot,bundle.receipt.queryResult.resultRoot)
 assert.equal(result.hits.length,4)
 const cards={}
 const remaining=new Set(bundle.receipt.queryResult.hits.map(hit=>hit.objectId))
 assert.equal(remaining.size,4)
 for(const {imageId,objectId,stateRoot} of result.hits){
  assert.ok(remaining.delete(objectId),'Unexpected or repeated object in search results')
  assert.equal(stateRoot,verified.stateRoot)
  const {content}=await call('knolo_get',{imageId,objectId,stateRoot})
  const match=/^source: cards\/(lagoon|bridge|island|decision)\.md\nlocator: [^\n]+\n\n([\s\S]+)$/.exec(content)
  assert.ok(match,content.slice(0,120))
  const [,name,body]=match
  assert.equal(body.trim(),read('cards/'+name+'.md').replaceAll('\r','').trim())
  assert.ok(!cards[name],'Duplicate card source')
  cards[name]={body,objectId}
 }
 assert.equal(remaining.size,0)
 assert.ok(cards.decision)
 for(const [id,expected] of [['lagoon','DECLINED'],['bridge','IMPROVED'],['island','UNKNOWN']]){
  const r=compare(readCard(cards[id].body))
  assert.equal(r.status,expected)
  assert.deepEqual(r.fixedRange,({lagoon:[50,50],bridge:[70,70],island:[35,85]})[id])
  if(!args.length) console.log(id,r)
 }
 const fresh=join(tmp,'fresh.json')
 cli('export',result.receipts[0].receiptId,'--config',config,'--redact','--out',fresh)
 assert.ok(check('verify',fresh).ok)
 assert.deepEqual(check('cite',fresh).pack,cited.pack)
 const bytes=fs.readFileSync('files.v5')
 bytes[bytes.length-1]^=1
 const altered=join(tmp,'altered.v5')
 fs.writeFileSync(altered,bytes)
 assert.throws(()=>check('verify','checkout.json',altered),e=>
   e.status===1 && e.stderr?.trim()==='knolo: Receipt bundle pack byte digest mismatch.')
 const report=(store,claim)=>({
  ...checkClaim(cards,store,claim),receiptId:verified.receiptId,citation:cited
 })
 assert.deepEqual(report('island','IMPROVED'),JSON.parse(read('island-answer.json')))
 if(args.length){
  console.log(JSON.stringify(report(args[1],args[2]),null,2))
 }else console.log('Fresh receipt verified. Altered copy rejected.')
}finally{await client.close()}
