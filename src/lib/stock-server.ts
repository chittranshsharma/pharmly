import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { Worker } from 'node:worker_threads'
import { status, type Item, type Shop } from './model'
import {
  MAX_BYTES,
  stockHistory,
  columns,
  StockError,
  checkVersion,
  compare,
  fields,
  record,
  writable,
  type Mapping,
} from './stock'

// Static CommonJS worker source. Workbook contents only travel through workerData.
// Isolation lets the parent stop a parser even when native library calls block.
const workerSource = String.raw`
const {parentPort,workerData}=require('node:worker_threads')
const fail=(code,row)=>{throw {code,row}}
const bytes=Buffer.from(workerData.bytes)
const maxRows=21000, maxCols=128
function checkArchive() {
 // Reject ZIP64, encrypted, overlapping and oversize entries. Validate the
 // actual expansion separately before allowing a workbook decoder to read it.
 const end=bytes.lastIndexOf(Buffer.from([80,75,5,6]))
 if(end<0||end+22>bytes.length)fail('corrupt')
 const count=bytes.readUInt16LE(end+10)
 if(!count||count>2048)fail('expansion')
 let offset=bytes.readUInt32LE(end+16), remaining=40*1024*1024
 const ranges=[]
 for(let i=0;i<count;i++){
  if(bytes.readUInt32LE(offset)!==0x02014b50)fail('corrupt')
  const method=bytes.readUInt16LE(offset+10),size=bytes.readUInt32LE(offset+20),expanded=bytes.readUInt32LE(offset+24)
  const nameLen=bytes.readUInt16LE(offset+28)
  const name=bytes.toString('utf8',offset+46,offset+46+nameLen)
  if(/vbaProject|externalLinks|macrosheets/i.test(name))fail('formula')
  if(expanded>remaining||size>bytes.length)fail('expansion')
  const local=bytes.readUInt32LE(offset+42)
  if(bytes.readUInt32LE(local)!==0x04034b50||bytes.readUInt16LE(local+8)!==method||bytes.readUInt16LE(local+6)&1)fail('corrupt')
  const start=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28)
  if(start+size>end||ranges.some(([a,b])=>local<b&&start+size>a))fail('corrupt')
  ranges.push([local,start+size])
  const chunk=bytes.subarray(start,start+size)
  if(method!==0&&method!==8)fail('corrupt')
  const actual=method===0?chunk:require('node:zlib').inflateRawSync(chunk,{maxOutputLength:Math.max(1,expanded)})
  if(actual.length!==expanded)fail('corrupt')
  remaining-=expanded
  offset+=46+nameLen+bytes.readUInt16LE(offset+30)+bytes.readUInt16LE(offset+32)
 }
 if(offset!==end)fail('corrupt')
}
function read(){
 const rows=[]
 let cells=0
 function push(row){
  if(rows.length>=maxRows)fail('rows')
  if(row.length>maxCols||(cells+=row.length)>800000)fail('expansion')
  if(row.some(v=>/^\s*[=+@]/u.test(v)))fail('formula',rows.length+1)
  rows.push(row)
 }
 if(workerData.ext==='csv'){
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
   if(text.includes('\x00'))fail('corrupt')
   // Guess delimiter using the report headings, including files with preambles.
   const sample=text.split(/\r\n?|\n/,30)
   const delimiters=[',','\t',';','|']
   const score=d=>sample.reduce((n,line)=>n+Number(line.includes(d)),0)
   const delimiter=delimiters.sort((a,b)=>score(b)-score(a))[0]
   require('papaparse').parse(text,{delimiter,step(result){
    if(result.errors.length)fail('corrupt',rows.length+1)
    push(result.data)
   }})
 }else{
   if(workerData.ext==='xlsx')checkArchive()
   else if(bytes.subarray(0,8).toString('hex')!=='d0cf11e0a1b11ae1')fail('corrupt')
   const XLSX=require('@e965/xlsx')
   const book=XLSX.read(bytes,{type:'buffer',sheets:0,sheetRows:maxRows+1,cellFormula:true,bookVBA:true,cellHTML:false,cellText:false})
   if(book.vbaraw)fail('formula')
   const sheet=book.Sheets[book.SheetNames[0]]
   if(!sheet||!sheet['!ref'])fail('empty')
   const end=XLSX.utils.decode_range(sheet['!ref']).e
   if(end.r>=maxRows)fail('rows')
   if(end.c>=maxCols||(end.c+1)*(end.r+1)>800000)fail('expansion')
   for(let r=0;r<=end.r;r++){
    const row=[]
    for(let c=0;c<=end.c;c++){
     const cell=sheet[XLSX.utils.encode_cell({r,c})]
     if(cell&&(cell.f!=null||cell.F!=null||cell.t==='e'||cell.l?.Target&&!cell.l.Target.startsWith('#')))fail('formula',r+1)
     row.push(cell?.v==null?'':String(cell.v))
    }
    push(row)
   }
 }
 return rows
}
try{parentPort.postMessage({rows:read()})}
catch(e){parentPort.postMessage({error:['expansion','rows','formula','empty'].includes(e.code)?e.code:'corrupt',row:e.row})}
`

let running = 0
export async function readStock(file: File): Promise<string[][]> {
  if (file.size > MAX_BYTES) throw new StockError('size')
  if (!file.size) throw new StockError('empty')
  const ext = /\.(xlsx|xls|csv)$/i.exec(file.name)?.[1].toLowerCase()
  if (!ext) throw new StockError('type')
  if (running >= 3) throw new StockError('busy')
  running++
  try {
    const bytes = await file.arrayBuffer()
    const worker = new Worker(workerSource, {
      eval: true,
      workerData: { bytes, ext },
      transferList: [bytes],
      execArgv: [],
      resourceLimits: { maxOldGenerationSizeMb: 256 },
    })
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      return await new Promise<string[][]>((resolve, reject) => {
        timer = setTimeout(() => reject(new StockError('timeout')), 10000)
        worker.once('message', ({ rows, error, row }) =>
          error ? reject(new StockError(error, row)) : resolve(rows),
        )
        worker.once('error', () => reject(new StockError('corrupt')))
        worker.once('exit', () => reject(new StockError('corrupt')))
      })
    } finally {
      clearTimeout(timer)
      await worker.terminate()
    }
  } finally {
    running--
  }
}
export const digest = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')
export type Preview = { version: number; expires: number; signature: string }
const PREVIEW_MS = 15 * 60000
function signature(
  s: Shop,
  actor: string,
  items: Item[],
  map: Mapping,
  file: string,
  key: string,
  expires: number,
) {
  const payload = JSON.stringify([
    s.id,
    actor,
    s.version,
    s.tier,
    s.profile.hospital,
    s.published,
    s.approved,
    s.slug,
    expires,
    file,
    map.row,
    fields.map((f) => map[f]),
    items,
  ])
  return createHmac('sha256', key).update(payload).digest('hex')
}
export function signPreview(
  s: Shop,
  actor: string,
  items: Item[],
  map: Mapping,
  file: string,
  key: string,
  now = Date.now(),
): Preview {
  const expires = now + PREVIEW_MS
  return {
    version: s.version,
    expires,
    signature: signature(s, actor, items, map, file, key, expires),
  }
}
export function publish(
  s: Shop,
  actor: string,
  items: Item[],
  map: Mapping,
  file: string,
  key: string,
  token: Preview,
  ack: boolean,
  now = Date.now(),
): Shop {
  if (!writable(s, now)) throw new StockError('locked')
  if (!items.length) throw new StockError('empty')
  const receipt = digest(actor + ':' + token.signature)
  if (s.history.some((event) => 'receipt' in event && event.receipt === receipt)) return s
  checkVersion(s, token.version, now)
  if (token.expires <= now || token.expires > now + PREVIEW_MS) throw new StockError('stale')
  const expected = signature(s, actor, items, map, file, key, token.expires)
  if (
    !/^[a-f0-9]{64}$/.test(token.signature) ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(token.signature))
  )
    throw new StockError('stale')
  if (compare(s.items, items).counts.removed && !ack) throw new StockError('ack')
  return record(s, items, 'import', now, receipt)
}

export const ownerScope = (shop: Shop, actor: string) => digest(JSON.stringify([shop.id, actor]))
type Event = Shop['history'][number] & {
  version?: number
  total?: number
  added?: number
  removed?: number
  changed?: number
}
export function inventory(shop: Shop, actor: string, now = Date.now()) {
  return {
    scope: ownerScope(shop, actor),
    live: status(shop, now) === 'live',
    editable: writable(shop, now),
    tier: shop.tier,
    hospital: shop.profile.hospital,
    low: shop.low,
    items: shop.items,
    version: shop.version,
    checked: shop.checked,
    due: shop.checked > 0 && shop.checked + 7 * 86400000 <= now,
    history: stockHistory(shop, now).map(
      ({ date, summary, version, total, added, removed, changed }: Event) => ({
        date,
        summary,
        version,
        total,
        added,
        removed,
        changed,
      }),
    ),
  }
}
export type Inventory = ReturnType<typeof inventory>
export function headings(sheet: string[][], saved?: Shop['mapping']) {
  let map: Mapping | undefined
  try {
    map = columns(sheet)
  } catch {
    const first = sheet.slice(0, 25).findIndex((row) => row.some((x) => x.trim()))
    if (first < 0) throw new StockError('header')
    map = columns(sheet, first)
  }
  const sample = sheet.slice(0, 27).map((row) => row.map((v) => v.slice(0, 90)))
  for (let row = 0; row < Math.min(sheet.length, 25); row++) {
    const value = saved?.[shape(sheet[row])]
    if (value)
      return {
        sample,
        map: { ...JSON.parse(value), row } as Mapping,
        saved: true,
      }
  }
  return { sample, map, saved: false }
}
export type Headings = ReturnType<typeof headings>
export function shape(header: string[]) {
  return digest(JSON.stringify(header.map((x) => x.trim().toLowerCase())))
}
