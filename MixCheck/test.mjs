import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readCard,compare} from './engine.mjs'
const sample=name=>readCard(readFileSync('cards/'+name+'.md','utf8'))
for(const [id,status,delta,mix] of [['lagoon','DECLINED',-10,20],['bridge','IMPROVED',10,0],['island','UNKNOWN',null,null]]){
 test(id,()=>{
  const rows=sample(id), r=compare(rows)
  assert.deepEqual([r.before,r.after,r.status,r.delta,r.mix],[60,70,status,delta,mix])
  assert.deepEqual(compare(rows.reverse()),r)
 })
}
test('no successes differs from no observations',()=>{
 const rows=sample('island'); rows[1][4]=20
 assert.equal(compare(rows).fixed,35)
})
test('exact fractional tie',()=>assert.equal(compare([['a',1,1,1,3],['b',0,1,2,3]]).status,'FLAT'))
test('new channel has zero baseline weight',()=>assert.equal(compare([['a',1,2,1,2],['b',0,0,4,4]]).status,'FLAT'))
test('bad input fails closed',()=>{
 for(const bad of [[],[['a',3,2,0,1]],[['a',0,2,-1,1]],[['a',1.2,2,1,1]],[['a',1,2,0,0]], [...sample('lagoon'),...sample('lagoon')]])
  assert.throws(()=>compare(bad))
 assert.throws(()=>readCard('no counts'))
})
test('all 99 card shares preserve the two negative channel changes',()=>{
 for(let n=1;n<100;n++){
  const r=compare([['card',54,60,8*n,10*n],['transfer',18,60,2*(100-n),10*(100-n)]])
  assert.equal(r.delta,-10)
  assert.ok(Math.abs(r.after-r.before-r.delta-r.mix)<1e-5)
 }
})
test('exactly one complete block, including CRLF inputs',()=>{
 const one='BEGIN_COUNTS\ncard 1 1 1 1\nEND_COUNTS'
 assert.deepEqual(readCard(one.replaceAll('\n','\r\n')),[['card',1,1,1,1]])
 for(const text of [one+'\n'+one,one+'\nBEGIN_COUNTS','END_COUNTS\n'+one,
   'BEGIN_COUNTS\n'+one,'BEGIN_COUNTS\nEND_COUNTS',one+' extra'])
   assert.throws(()=>readCard(text),/exactly one/)
})
test('small changes retain their magnitude and sign',()=>{
 for(const change of [1,-1]){
  const r=compare([['card',1,1e10,1+change,1e10]])
  assert.equal(r.delta,change*1e-8)
  assert.equal(r.status,change===1?'IMPROVED':'DECLINED')
 }
})
test('large products of denominators remain finite',()=>{
 const rows=Array.from({length:100},(_,i)=>['x'+i,1,10000,2,10000])
 assert.equal(compare(rows).delta,0.01)
})
import {mkdtempSync,rmSync,cpSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
test('viewer preserves label text without closing its script element',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mixcheck-'))
 try{
  for(const file of ['cards','template.html','viewer.mjs','engine.mjs'])
   cpSync(file,join(dir,file),{recursive:true})
  const key='</script><b>$&</b>'
  writeFileSync(join(dir,'cards/lagoon.md'),'BEGIN_COUNTS\n'+key+' 1 2 3 4\ncard 2 3 4 6\nEND_COUNTS')
  execFileSync(process.execPath,['viewer.mjs'],{cwd:dir})
  const html=readFileSync(join(dir,'index.html'),'utf8')
  assert.equal(html.split('</script>').length,2)
  assert.equal(JSON.parse(html.match(/const stores=(.+)/)[1])[0][0][0],key)
  assert.ok(!html.includes('innerHTML'))
 }finally{rmSync(dir,{recursive:true,force:true})}
})

import {checkClaim} from './claims.mjs'
const evidence=Object.fromEntries(['lagoon','island','bridge','decision'].map(id=>
 [id,{objectId:'fixture-'+id,body:readFileSync('cards/'+id+'.md','utf8')}]))

test('the same improvement claim has three different answers',()=>{
 for(const [store,decision] of [['lagoon','CONTRADICTED'],['bridge','SUPPORTED'],['island','ABSTAIN']]){
  const answer=checkClaim(evidence,store,'IMPROVED')
  assert.equal(answer.decision,decision)
  assert.deepEqual(answer.sources,{counts:'fixture-'+store,protocol:'fixture-decision'})
 }
})
test('a missing rate supports no direction, including flat',()=>{
 for(const claim of ['IMPROVED','DECLINED','FLAT']){
  const answer=checkClaim(evidence,'island',claim)
  assert.equal(answer.decision,'ABSTAIN')
  assert.deepEqual(answer.result.fixedRange,[35,85])
  assert.equal(answer.result.fixed,null)
 }
})
test('multiple missing channels use their baseline volume, never their row count',()=>{
 const rows=[['a',4,5,1,2],['b',0,1,0,0],['c',1,4,0,0]]
 assert.deepEqual(compare(rows).fixedRange,[25,75])
 assert.deepEqual(compare(rows.reverse()).fixedRange,[25,75])
})
test('no overlap gives the full logical range',()=>{
 assert.deepEqual(compare([['old',2,3,0,0],['new',0,0,2,3]]).fixedRange,[0,100])
})
test('observed zero collapses the range to an exact value',()=>{
 const rows=sample('island')
 rows[1][4]=20
 assert.deepEqual(compare(rows).fixedRange,[35,35])
})
test('the claim checker handles opposing claims and exact ties',()=>{
 assert.equal(checkClaim(evidence,'lagoon','DECLINED').decision,'SUPPORTED')
 assert.equal(checkClaim(evidence,'bridge','FLAT').decision,'CONTRADICTED')
 const lagoon={...evidence.lagoon,body:'BEGIN_COUNTS\na 1 3 2 6\nEND_COUNTS'}
 assert.equal(checkClaim({...evidence,lagoon},'lagoon','FLAT').decision,'SUPPORTED')
})
test('unknown questions and missing protocol references fail closed',()=>{
 assert.throws(()=>checkClaim(evidence,'unknown','IMPROVED'),/Expected/)
 assert.throws(()=>checkClaim(evidence,'lagoon','CAUSED'),/Expected/)
 assert.throws(()=>checkClaim({...evidence,decision:null},'lagoon','FLAT'),/references/)
 assert.throws(()=>checkClaim({...evidence,decision:evidence.lagoon},'lagoon','FLAT'),/references/)
})
test('channel labels must be nonblank strings with unambiguous identities',()=>{
 for(const id of [1,{},' ',' card','card ']) assert.throws(()=>compare([[id,1,2,1,2]]))
})
