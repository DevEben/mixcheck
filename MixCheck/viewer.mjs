import {readFileSync,writeFileSync} from 'node:fs'
import {readCard} from './engine.mjs'
const read=p=>readFileSync(p,'utf8')
const names=['Lagoon','Bridge','Island']
const data=names.map(n=>readCard(read('cards/'+n.toLowerCase()+'.md')))
// Callback replacements preserve dollar signs in channel labels.
const html=read('template.html')
  .replace('/*ENGINE*/',()=>read('engine.mjs').replaceAll('export function','function'))
  .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
if(process.argv.includes('--check')){
 if(read('index.html')!==html) throw Error('Viewer differs from source. Run node viewer.mjs.')
}else writeFileSync('index.html',html)
