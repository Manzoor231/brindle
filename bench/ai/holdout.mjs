// Separate task set fixed before evaluating the revised language guide.
// Use the scores on the original prompts only as development feedback.
const tasks = [
  ['Return the total price for units at cents each plus a flat 75 cents.', 'units:Int,cents:Int','Int', [[[2,100],275],[[0,400],75],[[5,1],80]]],
  ['Return 0 for zero, -1 for a negative input and 1 for a positive input.', 'x:Int','Int', [[[-4],-1],[[0],0],[[8],1]]],
  ['Return true exactly when one of the two flags is true.', 'a:Bool,b:Bool','Bool', [[[true,false],true],[[false,true],true],[[true,true],false],[[false,false],false]]],
  ['Return true when status is a successful HTTP status (200 through 299).','status:Int','Bool', [[[199],false],[[200],true],[[299],true],[[300],false]]],
  ['Return the number of seconds in hours h and minutes m combined.', 'h:Int,m:Int','Int', [[[1,0],3600],[[2,30],9000],[[0,1],60]]],
  ['Return "empty" for zero seats, "full" for ten or more and "open" otherwise.', 'seats:Int','Text', [[[0],'empty'],[[1],'open'],[[9],'open'],[[10],'full'],[[15],'full']]],
  ['Return the square of the difference of the two integers.', 'a:Int,b:Int','Int', [[[7,2],25],[[1,4],9],[[2,2],0]]],
  ['Return true if write is allowed: the user must be active and either an owner or a moderator.', 'active:Bool,owner:Bool,moderator:Bool','Bool', [[[true,false,true],true],[[true,true,false],true],[[false,true,true],false],[[true,false,false],false]]],
  ['Return the trimmed first and last names separated by exactly one space.', 'first:Text,last:Text','Text', [[[' A','B '],'A B'],[['Ann ',' Lee'],'Ann Lee']]],
  ['Return true if the trimmed text is empty.', 's:Text','Bool', [[[' '],true],[[''],true],[[' z '],false]]],
  ['Return "guest" when name is empty, otherwise return name unchanged.', 'name:Text','Text', [[[''],'guest'],[[' A '],' A ']]],
  ['Return true if path ends with ".png" ignoring case. Input is ASCII.', 'path:Text','Bool', [[['a.PNG'],true],[['b.pNg'],true],[['.pngx'],false],[['a'],false]]],
  ['Return the number of ASCII characters in a and b combined.', 'a:Text,b:Text','Int', [[['abc',' d'],5],[['','a'],1],[['',''],0]]],
  ['Return true for a case-insensitive match between the trimmed code and "ok".','code:Text','Bool', [[['Ok '],true],[[' OK'],true],[['okay'],false],[[''],false]]],
  ['Return the sum of the squares of all list elements.', 'xs:List[Int]','Int', [[[[]],0],[[[1,-2,3]],14],[[[4]],16]]],
  ['Count all elements strictly less than the threshold.', 'xs:List[Int],limit:Int','Int', [[[[],5],0],[[[2,5,6,1],5],2],[[[1,2],1],0]]],
  ['Return true if xs has any element strictly greater than 100.', 'xs:List[Int]','Bool', [[[[]],false],[[[100,99]],false],[[[101,4]],true]]],
  ['Return a list of the squares of each element in the same order.', 'xs:List[Int]','List[Int]', [[[[]],[]],[[[-1,0,3]],[1,0,9]]]],
  ['Return the product of all elements. For an empty list return one.', 'xs:List[Int]','Int', [[[[]],1],[[[2,3,4]],24],[[[9,0]],0]]],
  ['Return the sum of the first n positive odd integers. n is nonnegative.', 'n:Int','Int', [[[0],0],[[1],1],[[4],16],[[10],100]]]
]
export default tasks.map(([description, args, result, cases], id) => ({
  id: id+1, description, args:args.split(',').map(p=>p.split(':')), result,cases
}))
export const languages = ['Brindle', 'TypeScript']
const hints = {
  Brindle: 'Brindle syntax. fn add(x: Int, y: Int) -> Int { x + y } uses the final expression as result. You can also write return. Types Int, Text, Bool, List[Int]. One statement per line or use ;. let is immutable. Use var for mutable bindings. Example: fn bump(xs: List[Int]) -> List[Int] { var ys: List[Int] = []; for x in xs { ys = append(ys, x + 1) }; return ys }. if x < 0 { return 0 } else { return x }. while i < 4 { i += 1 }. Operators + - * / % == != > >= < <= && || !. Double quoted strings use +. Free functions trim(s), lower(s), length(s), starts(s, prefix), ends(s, suffix), size(xs). No methods, ternary or array indexing.',
  TypeScript: 'TypeScript syntax. function add(x: number, y: number): number { return x + y; }. Types number, string, boolean, number[]. One statement per line or use ;. const is immutable. Use let for mutable bindings. Example: function bump(xs: number[]): number[] { const ys: number[] = []; for (const x of xs) { ys.push(x + 1); } return ys; }. if (x < 0) { return 0; } else { return x; }. while (i < 4) { i += 1; }. Operators + - * / % === !== > >= < <= && || !. Double quoted strings use +. Methods and properties s.trim(), s.toLowerCase(), s.length, s.startsWith(prefix), s.endsWith(suffix), xs.length. Strict compiler.'
}
function ty(name, lang) {
  return lang === 'Brindle' ? name : ({Int:'number',Bool:'boolean',Text:'string','List[Int]':'number[]'})[name]
}
export function prompt(t, lang) {
  const params = t.args.map(([name,type]) => name + ': ' + ty(type, lang)).join(', ')
  const sig = (lang === 'Brindle' ? 'fn solve(' + params + ') -> ' : 'function solve(' + params + '): ') + ty(t.result, lang)
  return 'Implement one function in ' + lang + '. Output only the complete function, no explanations, imports, tests or comments.\n' +
    hints[lang] + '\nRequired signature: ' + sig + '\nTask: ' + t.description
}
