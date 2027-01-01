// Counts are integers. Keep comparisons exact even when weighted terms repeat.
export function readCard(text) {
  const lines=text.split(/\r\n?|\n/).map(line=>line.trim())
  const markers=lines.filter(line=>/^(BEGIN|END)_COUNTS\b/.test(line))
  const start=lines.indexOf('BEGIN_COUNTS'), end=lines.indexOf('END_COUNTS')
  if(markers.length!==2 || start<0 || end<=start+1)
    throw Error('Expected exactly one complete count block')
  return lines.slice(start+1,end).map(line=>{
    const [channel,...fields]=line.trim().split(/\s+/)
    if(fields.length!==4 || fields.some(s=>!/^\d+$/.test(s))) throw Error('Expected four counts')
    return [channel,...fields.map(Number)]
  })
}
export function compare(rows) {
  const ids=new Set()
  let base=0n, total=0n, later=0n, volume=0n, num=0n, den=1n
  let unobserved=0n
  const missing=[]
  for(const row of rows){
    const [key,a,b,c,d]=row
    if(row.length!==5 || typeof key!=='string' || !key || key.trim()!==key || ids.has(key) || row.slice(1).some(v=>!Number.isSafeInteger(v)||v<0)
      || a>b || c>d || !b && !d) throw Error('Invalid or duplicate channel')
    ids.add(key)
    base+=BigInt(a); total+=BigInt(b); later+=BigInt(c); volume+=BigInt(d)
    if(!d){missing.push(key);unobserved+=BigInt(b);continue}
    num=num*BigInt(d)+BigInt(b)*BigInt(c)*den
    den*=BigInt(d)
  }
  if(!total || !volume) throw Error('Empty period')
  // Divide only at the numeric boundary. Rescale large ratios together
  // so products of many denominators never become Infinity / Infinity.
  const pct=(x,y)=>{
    if(!x) return 0
    const magnitude=x<0n?-x:x
    const digits=19+y.toString().length-magnitude.toString().length
    const scaled=magnitude*10n**BigInt(digits)/y
    const value=Number(scaled+'e'+(2-digits))
    if(!value) throw RangeError('Nonzero percentage below numeric range')
    return x<0n?-value:value
  }
  const before=pct(base,total), after=pct(later,volume)
  // Missing channels contribute between zero and all of their baseline weight.
  const fixedRange=[pct(num,den*total),pct(num+unobserved*den,den*total)]
  const common={before,after,missing,fixedRange}
  if(missing.length) return {...common,status:'UNKNOWN',fixed:null,delta:null,mix:null}
  const diff=num-base*den
  return {...common,status:diff>0n?'IMPROVED':diff<0n?'DECLINED':'FLAT',
    fixed:fixedRange[0],delta:pct(diff,den*total),mix:pct(later*den*total-num*volume,volume*den*total)}
}
