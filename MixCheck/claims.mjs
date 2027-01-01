import {compare,readCard} from './engine.mjs'

// A directional claim always refers to the original mix. A valid receipt
// supplies the evidence. It never decides whether the claim is supported.
export function checkClaim(cards,store,claim) {
  if(!['lagoon','bridge','island'].includes(store)) throw Error('Expected lagoon, bridge or island')
  if(!['IMPROVED','DECLINED','FLAT'].includes(claim)) throw Error('Expected IMPROVED, DECLINED or FLAT')
  const {body,objectId}=cards[store]
  if(!objectId || !cards.decision?.objectId || objectId===cards.decision.objectId)
    throw Error('Separate evidence and protocol references required')
  const result=compare(readCard(body))
  const decision=result.status==='UNKNOWN'?'ABSTAIN':result.status===claim?'SUPPORTED':'CONTRADICTED'
  return {store,claim,decision,basis:'earlier channel shares',result,
    sources:{counts:objectId,protocol:cards.decision.objectId}}
}
