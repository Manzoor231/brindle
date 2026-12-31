// Fixed prompts and hidden examples are defined before generation.
// (description, parameters, result, input/output pairs).
const tasks = [
  ['Return twice the integer.', 'x:Int', 'Int', [[[4],8],[[0],0],[[-5],-10]]],
  ['Return the smaller of a and b.', 'a:Int,b:Int', 'Int', [[[2,5],2],[[6,-2],-2],[[1,1],1]]],
  ['Return x clamped to the inclusive interval from 0 to 100.', 'x:Int', 'Int', [[[-1],0],[[0],0],[[47],47],[[140],100]]],
  ['Return true exactly when age is at least 18 and verified is true.', 'age:Int,verified:Bool', 'Bool', [[[17,true],false],[[18,true],true],[[31,false],false]]],
  ['Return true exactly for odd integers including negative odd integers.', 'n:Int', 'Bool', [[[-3],true],[[4],false],[[0],false],[[5],true]]],
  ['Return the sum of all integers from 1 through n inclusive. n is nonnegative.', 'n:Int', 'Int', [[[0],0],[[1],1],[[5],15],[[9],45]]],
  ['Return factorial of n. 0 <= n <= 10.', 'n:Int', 'Int', [[[0],1],[[1],1],[[4],24],[[7],5040]]],
  ['Return the absolute difference between a and b.', 'a:Int,b:Int', 'Int', [[[1,7],6],[[5,5],0],[[9,-1],10]]],
  ['Return the median of the three integers.', 'a:Int,b:Int,c:Int', 'Int', [[[7,3,6],6],[[1,2,3],2],[[2,2,1],2],[[9,-8,-2],-2]]],
  ['Return true when n is divisible by 3 or 5 but not both.', 'n:Int', 'Bool', [[[3],true],[[5],true],[[15],false],[[0],false],[[8],false]]],
  ['Return "Hello, " followed by name and an exclamation mark.', 'name:Text', 'Text', [[['Ada'],'Hello, Ada!'],[[''],'Hello, !']]],
  ['Trim surrounding whitespace and convert the result to lowercase.', 's:Text', 'Text', [[[' Hi '],'hi'],[[''],''],[['A B'],'a b']]],
  ['Return true if the text starts with "api/" and ends with ".json".', 's:Text', 'Bool', [[['api/v1.json'],true],[['/api/a.json'],false],[['api/v1'],false]]],
  ['Return the number of characters in s after trimming whitespace. Input is ASCII.', 's:Text', 'Int', [[['  aa '],2],[[' '],0],[['a b'],3]]],
  ['Return a slash followed by the lowercase trimmed name.', 'name:Text', 'Text', [[['  Ada '],'/ada'],[[''],'/']]],
  ['Return "even" if n is even, otherwise "odd".', 'n:Int', 'Text', [[[0],'even'],[[-1],'odd'],[[6],'even']]],
  ['Return the sum of the elements. The empty list has sum zero.', 'xs:List[Int]', 'Int', [[[[]],0],[[[1,2,3]],6],[[[-1,0,9]],8]]],
  ['Count strictly positive elements in xs.', 'xs:List[Int]', 'Int', [[[[]],0],[[[0,-1,2,3]],2],[[[-1,-1]],0]]],
  ['Return true if xs contains target at least once.', 'xs:List[Int],target:Int', 'Bool', [[[[],0],false],[[[1,2,3],2],true],[[[1,2,3],4],false]]],
  ['Return a list with each integer doubled, preserving order.', 'xs:List[Int]', 'List[Int]', [[[[]],[]],[[[1,-2,3]],[2,-4,6]]]],
  ['Return all even integers in the original order, including duplicates.', 'xs:List[Int]', 'List[Int]', [[[[]],[]],[[[0,-2,3,4,4]],[0,-2,4,4]]]],
  ['Return true if every integer in xs is nonnegative. Empty counts as true.', 'xs:List[Int]', 'Bool', [[[[]],true],[[[1,0]],true],[[[0,-1,3]],false]]],
  ['Count how many elements equal target.', 'xs:List[Int],target:Int', 'Int', [[[[],0],0],[[[3,4,3],3],2],[[[2,2],1],0]]],
  ['Return the larger of zero and the maximum element of xs. Return zero for empty input.', 'xs:List[Int]', 'Int', [[[[]],0],[[[-3,-2]],0],[[[2,7,3]],7]]]
]
export default tasks.map(([description, args, result, cases], id) => ({
  id: id + 1, description, args: args.split(',').map(p => p.split(':')), result, cases
}))

function ty(name, lang) {
  return lang === 'Brindle' ? name : ({Int:'number',Bool:'boolean',Text:'string','List[Int]':'number[]'})[name]
}
export const languages = ['Brindle', 'TypeScript']
const hints = {
  Brindle: 'Use fn f(x: Int) -> Int { return x + 1 }. Types Int, Text, Bool, List[Int]. let is immutable. Use var n = 0 for mutable locals. Newline or ; separates statements. if x > 0 { return x } else { return 0 }. for x in xs { n = n + x }. while n < 3 { n = n + 1 }. Operators + - * / % == != > >= < <= && || !. Strings use double quotes and +. Builtins trim(s), lower(s), length(s), starts(s, prefix), ends(s, suffix), size(xs). Lists are immutable: var ys: List[Int] = []; ys = append(ys, x). No methods, ternary or array indexing.',
  TypeScript: 'Use function f(x: number): number { return x + 1; }. Types number, string, boolean, number[]. const is immutable. Use let n = 0 for mutable locals. Newline or ; separates statements. if (x > 0) { return x; } else { return 0; }. for (const x of xs) { n = n + x; }. while (n < 3) { n = n + 1; }. Operators + - * / % === !== > >= < <= && || !. Strings use double quotes and +. Builtins s.trim(), s.toLowerCase(), s.length, s.startsWith(prefix), s.endsWith(suffix), xs.length. Lists: const ys: number[] = []; ys.push(x). Strict compiler.'
}
export function prompt(t, lang) {
  const params = t.args.map(([name,type]) => name + ': ' + ty(type, lang)).join(', ')
  const sig = (lang === 'Brindle' ? 'fn solve(' + params + ') -> ' : 'function solve(' + params + '): ') + ty(t.result, lang)
  return 'Implement one function in ' + lang + '. Output only the complete function, no explanations, imports, tests or comments.\n' +
    hints[lang] + '\nRequired signature: ' + sig + '\nTask: ' + t.description
}
