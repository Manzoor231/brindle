// Frozen before generation. These are small backend policy functions, not
// server projects. Only signatures and natural language go into the prompt.
const examples = [
  ['Return page clamped to the inclusive range from 1 to last. last is positive.', 'page:Int,last:Int','Int', [[-1,5],[0,1],[2,5],[5,5],[10,6]], (p,n)=>Math.min(n,Math.max(1,p))],
  ['Return the zero-based database offset for a one-based page number and a positive page size.', 'page:Int,limit:Int','Int', [[1,10],[2,25],[4,1],[10,20]],(p,l)=>(p-1)*l],
  ['Return unused quota, never below zero. Both inputs are nonnegative.', 'quota:Int,used:Int','Int', [[10,3],[0,1],[6,6],[4,10]],(q,u)=>Math.max(0,q-u)],
  ['Return the number of complete groups of ten jobs in a nonnegative queue length.', 'pending:Int','Int', [[0],[9],[10],[37],[101]],n=>Math.floor(n/10)],
  ['Return the new retry delay in milliseconds. Double the previous delay but cap it at 30000.', 'milliseconds:Int','Int', [[0],[200],[15000],[18000],[32000]],x=>Math.min(x*2,30000)],
  ['Return the HTTP status 201 if a new row was created and 200 otherwise.', 'created:Bool','Int', [[true],[false]],x=>x?201:200],
  ['Return true for a cache hit only when the entry exists and now is strictly earlier than expiry.', 'exists:Bool,now:Int,expiry:Int','Bool', [[true,8,10],[true,10,10],[true,11,10],[false,1,2]],(e,t,x)=>e&&t<x],
  ['Return true if a retry is allowed. The request must be idempotent and the status must equal 429 or fall in 500 through 599 inclusive.', 'idempotent:Bool,status:Int','Bool', [[true,429],[true,499],[true,500],[true,599],[true,600],[false,429],[false,503]],(i,s)=>i&&(s===429||s>=500&&s<=599)],
  ['Return true if the body length is nonnegative and no larger than the configured maximum.', 'size:Int,maximum:Int','Bool', [[0,0],[-1,7],[9,9],[10,9]],(s,m)=>s>=0&&s<=m],
  ['Return true when a user can read. A suspended user can never read. Otherwise the resource must be public or the user must be its owner.', 'suspended:Bool,visible:Bool,owner:Bool','Bool', [[true,true,true],[true,false,true],[false,true,false],[false,false,true],[false,false,false]],(s,v,o)=>!s&&(v||o)],
  ['Return true when exactly one of header authentication and cookie authentication was supplied.', 'header:Bool,cookie:Bool','Bool', [[true,false],[false,true],[true,true],[false,false]],(a,b)=>a!==b],
  ['Return true if status requires a body-free response, defined here as any 1xx status, 204 or 304.', 'status:Int','Bool', [[99],[100],[199],[200],[204],[205],[304],[500]],s=>s>=100&&s<200||s===204||s===304],
  ['Return a canonical tenant label by trimming outer whitespace and converting ASCII letters to lowercase.', 'tenant:Text','Text', [[' Hello '],['AB-cD'],['  '],['MiX  UP']],s=>s.trim().toLowerCase()],
  ['Return a Redis-style cache key made of namespace, a single colon, and the decimal user ID.', 'namespace:Text,id:Int','Text', [['user',0],['abc',42],['',7],['x:y',91]],(n,i)=>n+':'+i],
  ['Return true if the method is GET or HEAD, ignoring letter case. Input is ASCII without spaces.', 'method:Text','Bool', [['Get'],['GET'],['head'],['HEAD'],['POST'],['GETS']],m=>['GET','HEAD'].includes(m.toUpperCase())],
  ['Return true only when the path starts with "/api/" and ends with ".json". Comparisons are case sensitive.', 'path:Text','Bool', [['/api/x.json'],['/api/x.JSON'],['/x.json'],['/api/x'],['api/x.json']],p=>p.startsWith('/api/')&&p.endsWith('.json')],
  ['Return "anonymous" when the trimmed user label is empty. Otherwise return the trimmed label.', 'label:Text','Text', [[''],['  '],[' A '],[' Joe Smith ']],s=>s.trim()||'anonymous'],
  ['Return true if the trimmed ASCII code has exactly six characters.', 'code:Text','Bool', [[' ABC123 '],['123'],['abcdefg'],['  '],['AA  12']],s=>s.trim().length===6],
  ['Return the total number of bytes across all chunks. Return zero for an empty input.', 'chunks:List[Int]','Int', [[[]],[[1]],[[0,2,7]],[[101,0,43,99]]],a=>a.reduce((s,n)=>s+n,0)],
  ['Return true if any recorded latency strictly exceeds the supplied maximum. The empty list returns false.', 'latencies:List[Int],maximum:Int','Bool', [[[],0],[[1,3],3],[[0,9],8],[[2],1]],(a,m)=>a.some(n=>n>m)],
  ['Return true when every received status is less than 400. The empty list returns true.', 'statuses:List[Int]','Bool', [[[]],[[200,399]],[[200,400]],[[500,200]]],a=>a.every(n=>n<400)],
  ['Count the recorded durations that are greater than or equal to the timeout.', 'times:List[Int],timeout:Int','Int', [[[],10],[[1,2,3],2],[[8,8],8],[[1],7]],(a,m)=>a.filter(n=>n>=m).length],
  ['Return a list containing only positive job IDs, preserving their order and duplicates.', 'ids:List[Int]','List[Int]', [[[]],[[0,-1]],[[-2,1,1,0,2]],[[9,4]]],a=>a.filter(n=>n>0)],
  ['Convert each integer duration from seconds to milliseconds and return a list in the same order.', 'seconds:List[Int]','List[Int]', [[[]],[[0,2,3]],[[4]],[[3,0,3]]],a=>a.map(n=>n*1000)]
]
export default examples.map(([description, args, result, cases, fn], id) => ({
  id:id+1, description, args:args.split(',').map(p=>p.split(':')), result,
  cases:cases.map(input=>[input,fn(...input)])
}))
export const languages = ['Brindle','TypeScript']
const hints = {
  Brindle: 'Brindle uses free functions. Copy the signature exactly. Write one expression or a complete if/else. Examples: fn add(a: Int, b: Int) -> Int { a + b } and fn name(ok: Bool) -> Text { if ok { "yes" } else { "no" } }. Use + - * / % == != < > <= >= && || ! and parentheses. Integer division truncates. Free functions min(a,b), max(a,b), abs(n), show(n), trim(s), lower(s), upper(s), length(s), starts(s,prefix), ends(s,suffix), contains(s,part). For integer lists use size(xs), sum(xs), any(xs, fn(x: Int) -> Bool { x == 1 }), every(xs, predicate), count_if(xs, predicate), filter(xs, predicate) and map(xs, fn(x: Int) -> Int { x + 1 }). No methods, imports, macros, loops or ternary.',
  TypeScript: 'TypeScript with strict checks. Copy the signature exactly. Write one return expression or a complete if/else. Examples: function add(a: number, b: number): number { return a + b; } and function name(ok: boolean): string { if (ok) { return "yes"; } else { return "no"; } }. Use + - * / % === !== < > <= >= && || ! and parentheses. For integer division use Math.trunc. Use Math.min(a,b), Math.max(a,b), Math.abs(n), String(n), s.trim(), s.toLowerCase(), s.toUpperCase(), s.length, s.startsWith(prefix), s.endsWith(suffix), s.includes(part). For integer arrays use xs.length, xs.reduce((a,b)=>a+b,0), xs.some(x=>x===1), xs.every(predicate), xs.filter(predicate).length, xs.filter(predicate), xs.map(x=>x+1). No imports, macros, loops or ternary.'
}
const type = (name,lang)=>lang==='Brindle'?name:({Int:'number',Bool:'boolean',Text:'string','List[Int]':'number[]'})[name]
export function prompt(t,lang) {
  const params=t.args.map(([n,v])=>n+': '+type(v,lang)).join(', ')
  const sig=(lang==='Brindle'?'fn solve('+params+') -> ':'function solve('+params+'): ')+type(t.result,lang)
  return 'Implement one function in '+lang+'. Output only the complete function, no explanations, imports, tests or comments.\n'+
    hints[lang]+'\nRequired signature: '+sig+'\nTask: '+t.description
}
