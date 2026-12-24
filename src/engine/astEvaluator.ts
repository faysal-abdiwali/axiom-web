import type { AstEvalResult, AstNodeSummary } from './types';

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

type ExprNode =
  | { kind: 'number'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '-' | '+'; operand: ExprNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode };

function tokenizeMath(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      let dots = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dots++;
        if (dots > 1) throw new Error(`Invalid number literal near "${num}."`);
        num += input[i++];
      }
      tokens.push({ type: 'NUMBER', value: num });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        ident += input[i++];
      }
      tokens.push({ type: 'IDENT', value: ident });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression.`);
  }
  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

class MathParser {
  private pos = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'EOF', value: '' };
  }

  private consume(): Token {
    const tok = this.peek();
    this.pos++;
    return tok;
  }

  parseExpression(): ExprNode {
    return this.parseAddSub();
  }

  private parseAddSub(): ExprNode {
    let left = this.parseMulDiv();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value as '+' | '-';
      const right = this.parseMulDiv();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMulDiv(): ExprNode {
    let left = this.parsePower();
    while (true) {
      const next = this.peek();
      if (next.type === 'OP' && (next.value === '*' || next.value === '/')) {
        const op = this.consume().value as '*' | '/';
        const right = this.parsePower();
        left = { kind: 'binary', op, left, right };
      } else if (next.type === 'IDENT' || next.type === 'LPAREN') {
        // Support implicit multiplication like 2x or 3(x + 4)
        const right = this.parsePower();
        left = { kind: 'binary', op: '*', left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parsePower(): ExprNode {
    let left = this.parseUnary();
    if (this.peek().type === 'OP' && this.peek().value === '^') {
      this.consume();
      const right = this.parsePower();
      left = { kind: 'binary', op: '^', left, right };
    }
    return left;
  }

  private parseUnary(): ExprNode {
    if (this.peek().type === 'OP' && (this.peek().value === '-' || this.peek().value === '+')) {
      const op = this.consume().value as '-' | '+';
      const operand = this.parseUnary();
      return { kind: 'unary', op, operand };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): ExprNode {
    const tok = this.peek();
    if (tok.type === 'NUMBER') {
      this.consume();
      return { kind: 'number', value: Number(tok.value) };
    }
    if (tok.type === 'IDENT') {
      this.consume();
      return { kind: 'var', name: tok.value };
    }
    if (tok.type === 'LPAREN') {
      this.consume();
      const inner = this.parseExpression();
      if (this.peek().type !== 'RPAREN') {
        throw new Error('Expected closing parenthesis ")".');
      }
      this.consume();
      return inner;
    }
    throw new Error(`Unexpected token "${tok.value || 'EOF'}" in expression.`);
  }
}

function toAstSummary(node: ExprNode): AstNodeSummary {
  switch (node.kind) {
    case 'number':
      return { kind: 'Literal', label: String(node.value) };
    case 'var':
      return { kind: 'Variable', label: node.name };
    case 'unary':
      return { kind: 'UnaryOp', label: node.op, children: [toAstSummary(node.operand)] };
    case 'binary':
      return {
        kind: 'BinaryOp',
        label: node.op,
        children: [toAstSummary(node.left), toAstSummary(node.right)],
      };
  }
}

function formatNumber(n: number): string {
  if (Math.abs(n) < 1e-12) return '0';
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(6)).toString();
}

function evaluateConstantAst(node: ExprNode, steps: string[]): number {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'var':
      throw new Error(`Unbound symbol "${node.name}" in arithmetic expression.`);
    case 'unary': {
      const val = evaluateConstantAst(node.operand, steps);
      return node.op === '-' ? -val : val;
    }
    case 'binary': {
      const l = evaluateConstantAst(node.left, steps);
      const r = evaluateConstantAst(node.right, steps);
      let res = 0;
      if (node.op === '+') res = l + r;
      else if (node.op === '-') res = l - r;
      else if (node.op === '*') res = l * r;
      else if (node.op === '/') {
        if (Math.abs(r) < 1e-12) throw new Error('Division by zero.');
        res = l / r;
      } else if (node.op === '^') {
        res = Math.pow(l, r);
      }
      steps.push(`Reduce (${formatNumber(l)} ${node.op} ${formatNumber(r)}) -> ${formatNumber(res)}`);
      return res;
    }
  }
}

interface LinearForm {
  coeff: number;
  constant: number;
  varName: string | null;
}

function reduceToLinear(node: ExprNode): LinearForm {
  switch (node.kind) {
    case 'number':
      return { coeff: 0, constant: node.value, varName: null };
    case 'var':
      return { coeff: 1, constant: 0, varName: node.name };
    case 'unary': {
      const inner = reduceToLinear(node.operand);
      return node.op === '-'
        ? { coeff: -inner.coeff, constant: -inner.constant, varName: inner.varName }
        : inner;
    }
    case 'binary': {
      const l = reduceToLinear(node.left);
      const r = reduceToLinear(node.right);
      const varName = l.varName ?? r.varName;
      if (l.varName && r.varName && l.varName !== r.varName) {
        throw new Error(`Multiple variables ("${l.varName}", "${r.varName}") are not supported in single-variable linear mode.`);
      }
      if (node.op === '+') {
        return { coeff: l.coeff + r.coeff, constant: l.constant + r.constant, varName };
      }
      if (node.op === '-') {
        return { coeff: l.coeff - r.coeff, constant: l.constant - r.constant, varName };
      }
      if (node.op === '*') {
        if (Math.abs(l.coeff) > 1e-12 && Math.abs(r.coeff) > 1e-12) {
          throw new Error('Non-linear term (variable * variable) detected.');
        }
        if (Math.abs(l.coeff) > 1e-12) {
          return { coeff: l.coeff * r.constant, constant: l.constant * r.constant, varName };
        }
        return { coeff: l.constant * r.coeff, constant: l.constant * r.constant, varName };
      }
      if (node.op === '/') {
        if (Math.abs(r.coeff) > 1e-12) {
          throw new Error('Cannot divide by a variable in linear equation mode.');
        }
        if (Math.abs(r.constant) < 1e-12) throw new Error('Division by zero.');
        return { coeff: l.coeff / r.constant, constant: l.constant / r.constant, varName };
      }
      if (node.op === '^') {
        if (Math.abs(l.coeff) > 1e-12 || Math.abs(r.coeff) > 1e-12) {
          throw new Error('Variable exponentiation is non-linear.');
        }
        return { coeff: 0, constant: Math.pow(l.constant, r.constant), varName: null };
      }
      return { coeff: 0, constant: 0, varName: null };
    }
  }
}

export function evaluateMathOrEquation(input: string): AstEvalResult {
  const cleaned = input.trim();
  if (!cleaned) {
    return {
      mode: 'arithmetic',
      input,
      result: 'Empty input',
      steps: ['Provide an arithmetic expression or linear equation.'],
      verified: false,
    };
  }

  if (cleaned.includes('=')) {
    const parts = cleaned.split('=');
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
      return {
        mode: 'linear_equation',
        input: cleaned,
        result: 'Syntax error: equation must have exactly one "=" with left and right sides.',
        steps: [],
        verified: false,
      };
    }

    try {
      const leftAst = new MathParser(tokenizeMath(parts[0])).parseExpression();
      const rightAst = new MathParser(tokenizeMath(parts[1])).parseExpression();
      const leftLin = reduceToLinear(leftAst);
      const rightLin = reduceToLinear(rightAst);
      const varName = leftLin.varName ?? rightLin.varName ?? 'x';

      const steps: string[] = [
        `Parse LHS AST and simplify -> ${formatNumber(leftLin.coeff)}${varName} + (${formatNumber(leftLin.constant)})`,
        `Parse RHS AST and simplify -> ${formatNumber(rightLin.coeff)}${varName} + (${formatNumber(rightLin.constant)})`,
      ];

      const netCoeff = leftLin.coeff - rightLin.coeff;
      const netConst = rightLin.constant - leftLin.constant;
      steps.push(`Collect ${varName} terms -> ${formatNumber(netCoeff)}${varName} = ${formatNumber(netConst)}`);

      let result = '';
      if (Math.abs(netCoeff) < 1e-12) {
        result = Math.abs(netConst) < 1e-12 ? 'Infinite solutions (identity 0 = 0)' : 'No solution (contradiction)';
      } else {
        const solution = netConst / netCoeff;
        result = `${varName} = ${formatNumber(solution)}`;
        steps.push(`Divide by ${formatNumber(netCoeff)} -> ${result}`);
        const lhsCheck = leftLin.coeff * solution + leftLin.constant;
        const rhsCheck = rightLin.coeff * solution + rightLin.constant;
        steps.push(`Verify substitution: LHS = ${formatNumber(lhsCheck)}, RHS = ${formatNumber(rhsCheck)}`);
      }

      return {
        mode: 'linear_equation',
        input: cleaned,
        result,
        steps,
        ast: {
          kind: 'Equation',
          label: '=',
          children: [toAstSummary(leftAst), toAstSummary(rightAst)],
        },
        verified: true,
      };
    } catch (err) {
      return {
        mode: 'linear_equation',
        input: cleaned,
        result: err instanceof Error ? err.message : 'Parse error',
        steps: [],
        verified: false,
      };
    }
  }

  try {
    const ast = new MathParser(tokenizeMath(cleaned)).parseExpression();
    const steps: string[] = [];
    const val = evaluateConstantAst(ast, steps);
    if (steps.length === 0) {
      steps.push(`Literal value -> ${formatNumber(val)}`);
    }
    return {
      mode: 'arithmetic',
      input: cleaned,
      result: formatNumber(val),
      steps,
      ast: toAstSummary(ast),
      verified: true,
    };
  } catch (err) {
    return {
      mode: 'arithmetic',
      input: cleaned,
      result: err instanceof Error ? err.message : 'Parse error',
      steps: [],
      verified: false,
    };
  }
}

interface LoopComplexity {
  nPower: number;
  mPower: number;
  logPower: number;
  label: string;
}

function combineSequential(a: LoopComplexity, b: LoopComplexity): LoopComplexity {
  const score = (c: LoopComplexity) => c.nPower * 100 + c.mPower * 40 + c.logPower * 10;
  return score(a) >= score(b) ? a : b;
}

function multiplyComplexity(a: LoopComplexity, b: LoopComplexity): LoopComplexity {
  return {
    nPower: a.nPower + b.nPower,
    mPower: a.mPower + b.mPower,
    logPower: a.logPower + b.logPower,
    label: formatBigO(a.nPower + b.nPower, a.mPower + b.mPower, a.logPower + b.logPower),
  };
}

function formatBigO(nPower: number, mPower: number, logPower: number): string {
  const parts: string[] = [];
  if (nPower === 1) parts.push('n');
  else if (nPower > 1) parts.push(`n^${nPower}`);
  if (mPower === 1) parts.push('m');
  else if (mPower > 1) parts.push(`m^${mPower}`);
  if (logPower === 1) parts.push('log n');
  else if (logPower > 1) parts.push(`(log n)^${logPower}`);
  if (parts.length === 0) return 'O(1)';
  return `O(${parts.join(' * ')})`;
}

function classifyForRange(header: string): LoopComplexity {
  const rangeMatch = header.match(/range\s*\(([^)]+)\)/);
  if (!rangeMatch) {
    // Iterating over a collection like `for item in items:`
    return { nPower: 1, mPower: 0, logPower: 0, label: 'O(n)' };
  }
  const args = rangeMatch[1].split(',').map((s) => s.trim());
  const boundExpr = args.length === 1 ? args[0] : args[1];

  if (/^\d+$/.test(boundExpr)) {
    return { nPower: 0, mPower: 0, logPower: 0, label: 'O(1)' };
  }
  if (/n\s*\*\s*n|n\s*\*\*\s*2/.test(boundExpr)) {
    return { nPower: 2, mPower: 0, logPower: 0, label: 'O(n^2)' };
  }
  if (/m\b/.test(boundExpr) && !/\bn\b/.test(boundExpr)) {
    return { nPower: 0, mPower: 1, logPower: 0, label: 'O(m)' };
  }
  return { nPower: 1, mPower: 0, logPower: 0, label: 'O(n)' };
}

interface PyLine {
  lineNo: number;
  indent: number;
  text: string;
}

export function analyzePythonComplexity(code: string): AstEvalResult {
  const rawLines = code.split(/\r?\n/);
  const lines: PyLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const indent = raw.search(/\S/);
    lines.push({ lineNo: i + 1, indent, text: trimmed });
  }

  if (lines.length === 0) {
    return {
      mode: 'python_complexity',
      input: code,
      result: 'O(1)',
      steps: ['No executable statements found.'],
      verified: false,
    };
  }

  const steps: string[] = [];

  function parseBlock(startIdx: number, minIndent: number): {
    complexity: LoopComplexity;
    nextIdx: number;
    nodes: AstNodeSummary[];
  } {
    let idx = startIdx;
    let blockComplexity: LoopComplexity = { nPower: 0, mPower: 0, logPower: 0, label: 'O(1)' };
    const nodes: AstNodeSummary[] = [];

    while (idx < lines.length && lines[idx].indent >= minIndent) {
      const current = lines[idx];
      if (current.text.startsWith('def ')) {
        const fnName = current.text.slice(4).split('(')[0].trim();
        steps.push(`Line ${current.lineNo}: FunctionDef "${fnName}"`);
        idx++;
        const childIndent = idx < lines.length && lines[idx].indent > current.indent ? lines[idx].indent : current.indent + 4;
        const body = parseBlock(idx, childIndent);
        idx = body.nextIdx;
        blockComplexity = combineSequential(blockComplexity, body.complexity);
        nodes.push({ kind: 'FunctionDef', label: fnName, children: body.nodes });
      } else if (current.text.startsWith('for ')) {
        const loopFactor = classifyForRange(current.text);
        steps.push(`Line ${current.lineNo}: ForLoop "${current.text}" -> factor ${loopFactor.label}`);
        idx++;
        const childIndent = idx < lines.length && lines[idx].indent > current.indent ? lines[idx].indent : current.indent + 4;
        const body = parseBlock(idx, childIndent);
        idx = body.nextIdx;
        const totalFor = multiplyComplexity(loopFactor, body.complexity);
        steps.push(`  Combine ForLoop body (${body.complexity.label}) * ${loopFactor.label} -> ${totalFor.label}`);
        blockComplexity = combineSequential(blockComplexity, totalFor);
        nodes.push({
          kind: 'ForLoop',
          label: `${current.text} [${totalFor.label}]`,
          children: body.nodes,
        });
      } else if (current.text.startsWith('while ')) {
        idx++;
        const childIndent = idx < lines.length && lines[idx].indent > current.indent ? lines[idx].indent : current.indent + 4;
        const bodyStart = idx;
        const body = parseBlock(idx, childIndent);
        idx = body.nextIdx;
        const bodyTexts = lines
          .slice(bodyStart, idx)
          .map((l) => l.text)
          .join(' ');
        const isLogarithmic = /\/\/=\s*2|\/=\s*2|\*=\s*2|>>=\s*1/.test(bodyTexts);
        const loopFactor: LoopComplexity = isLogarithmic
          ? { nPower: 0, mPower: 0, logPower: 1, label: 'O(log n)' }
          : { nPower: 1, mPower: 0, logPower: 0, label: 'O(n)' };
        steps.push(
          `Line ${current.lineNo}: WhileLoop "${current.text}" (${isLogarithmic ? 'multiplicative/halving step' : 'linear step'}) -> ${loopFactor.label}`
        );
        const totalWhile = multiplyComplexity(loopFactor, body.complexity);
        blockComplexity = combineSequential(blockComplexity, totalWhile);
        nodes.push({
          kind: 'WhileLoop',
          label: `${current.text} [${totalWhile.label}]`,
          children: body.nodes,
        });
      } else {
        nodes.push({ kind: 'Statement', label: current.text });
        idx++;
      }
    }

    return { complexity: blockComplexity, nextIdx: idx, nodes };
  }

  const parsed = parseBlock(0, lines[0].indent);
  const finalResult = parsed.complexity.label;
  steps.push(`Dominant asymptotic bound -> ${finalResult}`);

  return {
    mode: 'python_complexity',
    input: code,
    result: finalResult,
    steps,
    ast: {
      kind: 'Module',
      label: `Complexity: ${finalResult}`,
      children: parsed.nodes,
    },
    verified: true,
  };
}
