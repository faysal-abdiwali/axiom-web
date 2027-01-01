import type { AstNodeSummary } from './types';

export const MAX_TRACE_STEPS = 80;
export const MAX_LOOP_ITERS = 25;
export const MAX_CALL_DEPTH = 8;
export const MAX_LIST_LENGTH = 32;
export const MAX_DICT_KEYS = 32;

export type ProgramScalar = number | boolean | string;
export type ProgramDict = Record<string, ProgramScalar>;
export type ProgramValue = ProgramScalar | ProgramScalar[] | ProgramDict;

export function isProgramDict(v: ProgramValue): v is ProgramDict {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function formatScalarInsideContainer(v: ProgramScalar): string {
  return typeof v === 'string' ? JSON.stringify(v) : String(v);
}

export function formatProgramValue(v: ProgramValue): string {
  if (Array.isArray(v)) {
    return `[${v.map(formatScalarInsideContainer).join(', ')}]`;
  }
  if (isProgramDict(v)) {
    return `{${Object.entries(v)
      .map(([k, val]) => `${JSON.stringify(k)}: ${formatScalarInsideContainer(val)}`)
      .join(', ')}}`;
  }
  return String(v);
}

function cloneValue(v: ProgramValue): ProgramValue {
  if (Array.isArray(v)) return [...v];
  if (isProgramDict(v)) return { ...v };
  return v;
}

function cloneEnv(env: Record<string, ProgramValue>): Record<string, ProgramValue> {
  const out: Record<string, ProgramValue> = {};
  for (const [k, v] of Object.entries(env)) {
    out[k] = cloneValue(v);
  }
  return out;
}

export interface ProgramTraceStep {
  stepNumber: number;
  lineNo: number;
  statement: string;
  env: Record<string, ProgramValue>;
  callStack?: string[];
  changedVar?: string;
  changedValue?: ProgramValue;
  branchTaken?: boolean;
  output?: string;
}

export interface ProgramTraceResult {
  ok: boolean;
  error?: string;
  ast?: AstNodeSummary;
  steps: ProgramTraceStep[];
  finalEnv: Record<string, ProgramValue>;
  outputs: string[];
  truncated: boolean;
}

type Stmt =
  | { kind: 'assign'; lineNo: number; raw: string; name: string; op: '=' | '+=' | '-=' | '*='; expr: string }
  | { kind: 'index_assign'; lineNo: number; raw: string; name: string; indexExpr: string; op: '=' | '+=' | '-=' | '*='; expr: string }
  | { kind: 'append'; lineNo: number; raw: string; name: string; expr: string }
  | { kind: 'print'; lineNo: number; raw: string; args: string[] }
  | { kind: 'for'; lineNo: number; raw: string; varName: string; rangeArgs: string[]; body: Stmt[] }
  | { kind: 'for_each'; lineNo: number; raw: string; varName: string; iterableExpr: string; body: Stmt[] }
  | { kind: 'while'; lineNo: number; raw: string; cond: string; body: Stmt[] }
  | {
      kind: 'if';
      lineNo: number;
      raw: string;
      cond: string;
      thenBody: Stmt[];
      elifBranches: Array<{ lineNo: number; raw: string; cond: string; body: Stmt[] }>;
      elseBody: Stmt[];
    }
  | { kind: 'break'; lineNo: number; raw: string }
  | { kind: 'continue'; lineNo: number; raw: string }
  | { kind: 'def'; lineNo: number; raw: string; name: string; params: string[]; body: Stmt[] }
  | { kind: 'return'; lineNo: number; raw: string; expr?: string }
  | { kind: 'pass'; lineNo: number; raw: string };

interface RawLine {
  lineNo: number;
  indent: number;
  text: string;
}

type ExprTok =
  | { type: 'num'; value: number }
  | { type: 'bool'; value: boolean }
  | { type: 'str'; value: string }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lp' }
  | { type: 'rp' }
  | { type: 'lb' }
  | { type: 'rb' }
  | { type: 'lc' }
  | { type: 'rc' }
  | { type: 'colon' }
  | { type: 'comma' };

function tokenizeExpr(src: string): ExprTok[] {
  const tokens: ExprTok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      let str = '';
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < src.length) {
          i += 1;
          str += src[i++];
        } else {
          str += src[i++];
        }
      }
      if (i >= src.length || src[i] !== quote) {
        throw new Error(`Unterminated string literal in expression "${src}"`);
      }
      i += 1;
      tokens.push({ type: 'str', value: str });
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(src[i + 1] ?? ''))) {
      let num = '';
      while (i < src.length && /[\d.]/.test(src[i])) {
        num += src[i++];
      }
      const parsed = Number(num);
      if (!Number.isFinite(parsed)) throw new Error(`Invalid number literal: ${num}`);
      tokens.push({ type: 'num', value: parsed });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) {
        id += src[i++];
      }
      if (id === 'True' || id === 'true') tokens.push({ type: 'bool', value: true });
      else if (id === 'False' || id === 'false') tokens.push({ type: 'bool', value: false });
      else if (id === 'and' || id === 'or' || id === 'not') tokens.push({ type: 'op', value: id });
      else tokens.push({ type: 'id', value: id });
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['//', '**', '==', '!=', '<=', '>='].includes(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lp' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rp' });
      i += 1;
      continue;
    }
    if (ch === '[') {
      tokens.push({ type: 'lb' });
      i += 1;
      continue;
    }
    if (ch === ']') {
      tokens.push({ type: 'rb' });
      i += 1;
      continue;
    }
    if (ch === '{') {
      tokens.push({ type: 'lc' });
      i += 1;
      continue;
    }
    if (ch === '}') {
      tokens.push({ type: 'rc' });
      i += 1;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }
    if ('+-*/%^<>'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression "${src}"`);
  }
  return tokens;
}

class SafeExprEvaluator {
  private pos = 0;
  constructor(
    private readonly tokens: ExprTok[],
    private readonly env: Record<string, ProgramValue>,
    private readonly callFn?: (name: string, args: ProgramValue[]) => ProgramValue
  ) {}

  private peek(): ExprTok | undefined {
    return this.tokens[this.pos];
  }

  private consume(): ExprTok {
    return this.tokens[this.pos++];
  }

  eval(): ProgramValue {
    const val = this.parseOr();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected trailing tokens in expression');
    }
    return val;
  }

  private parseOr(): ProgramValue {
    let left = this.parseAnd();
    while (this.peek()?.type === 'op' && (this.peek() as { value: string }).value === 'or') {
      this.consume();
      const right = this.parseAnd();
      left = Boolean(left) || Boolean(right);
    }
    return left;
  }

  private parseAnd(): ProgramValue {
    let left = this.parseNot();
    while (this.peek()?.type === 'op' && (this.peek() as { value: string }).value === 'and') {
      this.consume();
      const right = this.parseNot();
      left = Boolean(left) && Boolean(right);
    }
    return left;
  }

  private parseNot(): ProgramValue {
    if (this.peek()?.type === 'op' && (this.peek() as { value: string }).value === 'not') {
      this.consume();
      return !Boolean(this.parseNot());
    }
    return this.parseCmp();
  }

  private parseCmp(): ProgramValue {
    let left = this.parseAdd();
    const t = this.peek();
    if (t?.type === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(t.value)) {
      const op = (this.consume() as { value: string }).value;
      const right = this.parseAdd();
      if (op === '==') return formatProgramValue(left) === formatProgramValue(right) && typeof left === typeof right;
      if (op === '!=') return formatProgramValue(left) !== formatProgramValue(right) || typeof left !== typeof right;
      const l = this.asNum(left);
      const r = this.asNum(right);
      switch (op) {
        case '<':
          return l < r;
        case '<=':
          return l <= r;
        case '>':
          return l > r;
        case '>=':
          return l >= r;
      }
    }
    return left;
  }

  private asNum(v: ProgramValue): number {
    if (Array.isArray(v) || isProgramDict(v) || typeof v === 'string') {
      throw new Error('Numeric arithmetic and ordering comparisons require numbers or booleans');
    }
    return typeof v === 'boolean' ? (v ? 1 : 0) : v;
  }

  private parseAdd(): ProgramValue {
    let left = this.parseMul();
    while (this.peek()?.type === 'op' && ['+', '-'].includes((this.peek() as { value: string }).value)) {
      const op = (this.consume() as { value: string }).value;
      const right = this.parseMul();
      left = op === '+' ? this.asNum(left) + this.asNum(right) : this.asNum(left) - this.asNum(right);
    }
    return left;
  }

  private parseMul(): ProgramValue {
    let left = this.parseUnary();
    while (
      this.peek()?.type === 'op' &&
      ['*', '/', '//', '%'].includes((this.peek() as { value: string }).value)
    ) {
      const op = (this.consume() as { value: string }).value;
      const right = this.asNum(this.parseUnary());
      const l = this.asNum(left);
      if ((op === '/' || op === '//' || op === '%') && right === 0) {
        throw new Error('Division by zero (domain-exit)');
      }
      if (op === '*') left = l * right;
      else if (op === '/') left = Number((l / right).toFixed(6));
      else if (op === '//') left = Math.floor(l / right);
      else left = l % right;
    }
    return left;
  }

  private parseUnary(): ProgramValue {
    const t = this.peek();
    if (t?.type === 'op' && t.value === '-') {
      this.consume();
      return -this.asNum(this.parseUnary());
    }
    if (t?.type === 'op' && t.value === '+') {
      this.consume();
      return this.asNum(this.parseUnary());
    }
    return this.parsePow();
  }

  private parsePow(): ProgramValue {
    const base = this.parsePrimary();
    const t = this.peek();
    if (t?.type === 'op' && (t.value === '**' || t.value === '^')) {
      this.consume();
      const exp = this.asNum(this.parseUnary());
      const res = Math.pow(this.asNum(base), exp);
      if (!Number.isFinite(res)) throw new Error('Numeric overflow in exponentiation');
      return Number(res.toFixed(6));
    }
    return base;
  }

  private parsePrimary(): ProgramValue {
    const t = this.peek();
    if (!t) throw new Error('Unexpected end of expression');
    if (t.type === 'num' || t.type === 'bool' || t.type === 'str') {
      this.consume();
      return t.value;
    }
    if (t.type === 'lb') {
      this.consume();
      const items: ProgramScalar[] = [];
      if (this.peek()?.type !== 'rb') {
        const pushItem = (val: ProgramValue) => {
          if (Array.isArray(val) || isProgramDict(val)) {
            throw new Error('Nested lists or dicts are not supported in this bounded tracer');
          }
          if (items.length >= MAX_LIST_LENGTH) {
            throw new Error(`Maximum list length (${MAX_LIST_LENGTH}) exceeded`);
          }
          items.push(typeof val === 'number' ? Number(val.toFixed(6)) : val);
        };
        pushItem(this.parseOr());
        while (this.peek()?.type === 'comma') {
          this.consume();
          if (this.peek()?.type === 'rb') break;
          pushItem(this.parseOr());
        }
      }
      if (this.peek()?.type !== 'rb') throw new Error('Missing closing bracket "]"');
      this.consume();
      return items;
    }
    if (t.type === 'lc') {
      this.consume();
      const dict: ProgramDict = {};
      if (this.peek()?.type !== 'rc') {
        const readEntry = () => {
          const keyVal = this.parseOr();
          if (typeof keyVal !== 'string' && typeof keyVal !== 'number') {
            throw new Error('Dictionary keys must be strings or numbers');
          }
          if (this.peek()?.type !== 'colon') {
            throw new Error('Missing ":" between dictionary key and value');
          }
          this.consume();
          const val = this.parseOr();
          if (Array.isArray(val) || isProgramDict(val)) {
            throw new Error('Nested lists or dicts are not supported in this bounded tracer');
          }
          const keyStr = String(keyVal);
          if (!(keyStr in dict) && Object.keys(dict).length >= MAX_DICT_KEYS) {
            throw new Error(`Maximum dict key count (${MAX_DICT_KEYS}) exceeded`);
          }
          dict[keyStr] = typeof val === 'number' ? Number(val.toFixed(6)) : val;
        };
        readEntry();
        while (this.peek()?.type === 'comma') {
          this.consume();
          if (this.peek()?.type === 'rc') break;
          readEntry();
        }
      }
      if (this.peek()?.type !== 'rc') throw new Error('Missing closing brace "}"');
      this.consume();
      return dict;
    }
    if (t.type === 'id') {
      this.consume();
      if (this.peek()?.type === 'lp') {
        this.consume();
        const args: ProgramValue[] = [];
        if (this.peek()?.type !== 'rp') {
          args.push(this.parseOr());
          while (this.peek()?.type === 'comma') {
            this.consume();
            args.push(this.parseOr());
          }
        }
        if (this.peek()?.type !== 'rp') throw new Error(`Missing ")" in call to "${t.value}"`);
        this.consume();
        if (t.value === 'len') {
          if (args.length !== 1) {
            throw new Error('len() expects a single list, dict, or string argument');
          }
          if (Array.isArray(args[0])) return args[0].length;
          if (isProgramDict(args[0])) return Object.keys(args[0]).length;
          if (typeof args[0] === 'string') return args[0].length;
          throw new Error('len() expects a list, dict, or string');
        }
        if (!this.callFn) {
          throw new Error(`Function "${t.value}" cannot be called here`);
        }
        return this.callFn(t.value, args);
      }
      if (!(t.value in this.env)) {
        throw new Error(`Undefined variable "${t.value}"`);
      }
      let val: ProgramValue = this.env[t.value];
      if (this.peek()?.type === 'lb') {
        this.consume();
        const idxVal = this.parseOr();
        if (this.peek()?.type !== 'rb') throw new Error('Missing closing bracket "]"');
        this.consume();
        if (isProgramDict(val)) {
          if (typeof idxVal !== 'string' && typeof idxVal !== 'number') {
            throw new Error(`Dictionary key for "${t.value}" must be a string or number`);
          }
          const k = String(idxVal);
          if (!(k in val)) {
            throw new Error(`KeyError: key ${JSON.stringify(k)} not found in "${t.value}"`);
          }
          val = val[k];
        } else if (Array.isArray(val)) {
          if (typeof idxVal !== 'number' || !Number.isInteger(idxVal)) {
            throw new Error(`List index for "${t.value}" must be an integer`);
          }
          const resolved = idxVal < 0 ? val.length + idxVal : idxVal;
          if (resolved < 0 || resolved >= val.length) {
            throw new Error(`IndexError: index ${idxVal} out of range for "${t.value}" (len ${val.length})`);
          }
          val = val[resolved];
        } else {
          throw new Error(`"${t.value}" is not a list or dict and cannot be indexed`);
        }
      }
      return val;
    }
    if (t.type === 'lp') {
      this.consume();
      const val = this.parseOr();
      if (this.peek()?.type !== 'rp') throw new Error('Missing closing parenthesis ")"');
      this.consume();
      return val;
    }
    throw new Error('Invalid expression syntax');
  }
}

function evalExpr(
  expr: string,
  env: Record<string, ProgramValue>,
  callFn?: (name: string, args: ProgramValue[]) => ProgramValue
): ProgramValue {
  const tokens = tokenizeExpr(expr);
  return new SafeExprEvaluator(tokens, env, callFn).eval();
}

function splitTopLevelArgs(argStr: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let cur = '';
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && i + 1 < argStr.length) {
        cur += argStr[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * Normalizes single-line semicolon-separated snippets (e.g. from Fact Ledger Workbench)
 * into indented multi-line source without losing real multi-line input.
 */
export function normalizeProgramSource(src: string): string {
  let text = src.replace(/\\n/g, '\n').trim();
  if (!text.includes('\n') && text.includes(';')) {
    const parts = text
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean);
    const lines: string[] = [];
    let indent = 0;
    for (const part of parts) {
      const m = /^(def\s+.+:|for\s+.+:|while\s+.+:|if\s+.+:)\s*(.+)$/.exec(part);
      if (m) {
        lines.push(`${'    '.repeat(indent)}${m[1]}`);
        lines.push(`${'    '.repeat(indent + 1)}${m[2]}`);
      } else if (/^(?:def|for|while|if)\s+.+:$/.test(part)) {
        lines.push(`${'    '.repeat(indent)}${part}`);
        indent += 1;
      } else {
        lines.push(`${'    '.repeat(indent)}${part}`);
      }
    }
    text = lines.join('\n');
  }
  return text;
}

function parseBlock(lines: RawLine[], startIdx: number, minIndent: number): { stmts: Stmt[]; nextIdx: number } {
  const stmts: Stmt[] = [];
  let i = startIdx;

  while (i < lines.length) {
    const line = lines[i];
    if (line.indent < minIndent) break;
    if (line.indent > minIndent) {
      throw new Error(`Line ${line.lineNo}: unexpected indentation`);
    }

    const t = line.text;
    if (t === 'pass') {
      stmts.push({ kind: 'pass', lineNo: line.lineNo, raw: t });
      i += 1;
      continue;
    }

    if (t === 'break') {
      stmts.push({ kind: 'break', lineNo: line.lineNo, raw: t });
      i += 1;
      continue;
    }

    if (t === 'continue') {
      stmts.push({ kind: 'continue', lineNo: line.lineNo, raw: t });
      i += 1;
      continue;
    }

    if (t.startsWith('else:') || /^elif\s+/.test(t)) {
      break;
    }

    const defMatch = /^def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)\s*:$/.exec(t);
    if (defMatch) {
      const next = lines[i + 1];
      if (!next || next.indent <= line.indent) {
        throw new Error(`Line ${line.lineNo}: expected indented function body`);
      }
      const params = splitTopLevelArgs(defMatch[2]).map((p) => {
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(p)) {
          throw new Error(`Line ${line.lineNo}: invalid parameter name "${p}"`);
        }
        return p;
      });
      const parsedBody = parseBlock(lines, i + 1, next.indent);
      stmts.push({
        kind: 'def',
        lineNo: line.lineNo,
        raw: t,
        name: defMatch[1],
        params,
        body: parsedBody.stmts,
      });
      i = parsedBody.nextIdx;
      continue;
    }

    const returnMatch = /^return(?:\s+(.+))?$/.exec(t);
    if (returnMatch) {
      stmts.push({
        kind: 'return',
        lineNo: line.lineNo,
        raw: t,
        expr: returnMatch[1]?.trim() || undefined,
      });
      i += 1;
      continue;
    }

    const forMatch = /^for\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+in\s+range\s*\(([^)]+)\)\s*:$/.exec(t);
    if (forMatch) {
      const next = lines[i + 1];
      if (!next || next.indent <= line.indent) {
        throw new Error(`Line ${line.lineNo}: expected indented loop body`);
      }
      const parsedBody = parseBlock(lines, i + 1, next.indent);
      stmts.push({
        kind: 'for',
        lineNo: line.lineNo,
        raw: t,
        varName: forMatch[1],
        rangeArgs: splitTopLevelArgs(forMatch[2]),
        body: parsedBody.stmts,
      });
      i = parsedBody.nextIdx;
      continue;
    }

    const forEachMatch = /^for\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+in\s+(.+)\s*:$/.exec(t);
    if (forEachMatch) {
      const next = lines[i + 1];
      if (!next || next.indent <= line.indent) {
        throw new Error(`Line ${line.lineNo}: expected indented loop body`);
      }
      const parsedBody = parseBlock(lines, i + 1, next.indent);
      stmts.push({
        kind: 'for_each',
        lineNo: line.lineNo,
        raw: t,
        varName: forEachMatch[1],
        iterableExpr: forEachMatch[2].trim(),
        body: parsedBody.stmts,
      });
      i = parsedBody.nextIdx;
      continue;
    }

    const whileMatch = /^while\s+(.+)\s*:$/.exec(t);
    if (whileMatch) {
      const next = lines[i + 1];
      if (!next || next.indent <= line.indent) {
        throw new Error(`Line ${line.lineNo}: expected indented while body`);
      }
      const parsedBody = parseBlock(lines, i + 1, next.indent);
      stmts.push({
        kind: 'while',
        lineNo: line.lineNo,
        raw: t,
        cond: whileMatch[1].trim(),
        body: parsedBody.stmts,
      });
      i = parsedBody.nextIdx;
      continue;
    }

    const ifMatch = /^if\s+(.+)\s*:$/.exec(t);
    if (ifMatch) {
      const next = lines[i + 1];
      if (!next || next.indent <= line.indent) {
        throw new Error(`Line ${line.lineNo}: expected indented if body`);
      }
      const parsedThen = parseBlock(lines, i + 1, next.indent);
      const elifBranches: Array<{ lineNo: number; raw: string; cond: string; body: Stmt[] }> = [];
      let elseBody: Stmt[] = [];
      let afterIdx = parsedThen.nextIdx;
      while (
        afterIdx < lines.length &&
        lines[afterIdx].indent === line.indent
      ) {
        const elifMatch = /^elif\s+(.+)\s*:$/.exec(lines[afterIdx].text);
        if (!elifMatch) break;
        const elifNext = lines[afterIdx + 1];
        if (!elifNext || elifNext.indent <= line.indent) {
          throw new Error(`Line ${lines[afterIdx].lineNo}: expected indented elif body`);
        }
        const parsedElif = parseBlock(lines, afterIdx + 1, elifNext.indent);
        elifBranches.push({
          lineNo: lines[afterIdx].lineNo,
          raw: lines[afterIdx].text,
          cond: elifMatch[1].trim(),
          body: parsedElif.stmts,
        });
        afterIdx = parsedElif.nextIdx;
      }
      if (
        afterIdx < lines.length &&
        lines[afterIdx].indent === line.indent &&
        lines[afterIdx].text === 'else:'
      ) {
        const elseNext = lines[afterIdx + 1];
        if (!elseNext || elseNext.indent <= line.indent) {
          throw new Error(`Line ${lines[afterIdx].lineNo}: expected indented else body`);
        }
        const parsedElse = parseBlock(lines, afterIdx + 1, elseNext.indent);
        elseBody = parsedElse.stmts;
        afterIdx = parsedElse.nextIdx;
      }
      stmts.push({
        kind: 'if',
        lineNo: line.lineNo,
        raw: t,
        cond: ifMatch[1].trim(),
        thenBody: parsedThen.stmts,
        elifBranches,
        elseBody,
      });
      i = afterIdx;
      continue;
    }

    const printMatch = /^print\s*\((.*)\)$/.exec(t);
    if (printMatch) {
      stmts.push({
        kind: 'print',
        lineNo: line.lineNo,
        raw: t,
        args: splitTopLevelArgs(printMatch[1]),
      });
      i += 1;
      continue;
    }

    const appendMatch = /^([a-zA-Z_][a-zA-Z0-9_]*)\.append\s*\((.+)\)$/.exec(t);
    if (appendMatch) {
      stmts.push({
        kind: 'append',
        lineNo: line.lineNo,
        raw: t,
        name: appendMatch[1],
        expr: appendMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    const indexAssignMatch = /^([a-zA-Z_][a-zA-Z0-9_]*)\s*\[([^\]]+)\]\s*(\+=|-=|\*=|=)\s*(.+)$/.exec(t);
    if (indexAssignMatch) {
      stmts.push({
        kind: 'index_assign',
        lineNo: line.lineNo,
        raw: t,
        name: indexAssignMatch[1],
        indexExpr: indexAssignMatch[2].trim(),
        op: indexAssignMatch[3] as '=' | '+=' | '-=' | '*=',
        expr: indexAssignMatch[4].trim(),
      });
      i += 1;
      continue;
    }

    const assignMatch = /^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|\*=|=)\s*(.+)$/.exec(t);
    if (assignMatch) {
      stmts.push({
        kind: 'assign',
        lineNo: line.lineNo,
        raw: t,
        name: assignMatch[1],
        op: assignMatch[2] as '=' | '+=' | '-=' | '*=',
        expr: assignMatch[3].trim(),
      });
      i += 1;
      continue;
    }

    throw new Error(`Line ${line.lineNo}: unsupported statement "${t}"`);
  }

  return { stmts, nextIdx: i };
}

function stmtToAst(stmt: Stmt): AstNodeSummary {
  if (stmt.kind === 'assign') {
    return { kind: 'Assign', label: `${stmt.name} ${stmt.op} ${stmt.expr}` };
  }
  if (stmt.kind === 'index_assign') {
    return { kind: 'IndexAssign', label: `${stmt.name}[${stmt.indexExpr}] ${stmt.op} ${stmt.expr}` };
  }
  if (stmt.kind === 'append') {
    return { kind: 'Append', label: `${stmt.name}.append(${stmt.expr})` };
  }
  if (stmt.kind === 'for_each') {
    return {
      kind: 'ForEach',
      label: `${stmt.varName} in ${stmt.iterableExpr}`,
      children: stmt.body.map(stmtToAst),
    };
  }
  if (stmt.kind === 'print') {
    return { kind: 'Print', label: `print(${stmt.args.join(', ')})` };
  }
  if (stmt.kind === 'pass') {
    return { kind: 'Pass', label: 'pass' };
  }
  if (stmt.kind === 'break') {
    return { kind: 'Break', label: 'break' };
  }
  if (stmt.kind === 'continue') {
    return { kind: 'Continue', label: 'continue' };
  }
  if (stmt.kind === 'return') {
    return { kind: 'Return', label: stmt.expr ? `return ${stmt.expr}` : 'return' };
  }
  if (stmt.kind === 'def') {
    return {
      kind: 'FuncDef',
      label: `${stmt.name}(${stmt.params.join(', ')})`,
      children: stmt.body.map(stmtToAst),
    };
  }
  if (stmt.kind === 'for') {
    return {
      kind: 'ForLoop',
      label: `${stmt.varName} in range(${stmt.rangeArgs.join(', ')})`,
      children: stmt.body.map(stmtToAst),
    };
  }
  if (stmt.kind === 'while') {
    return {
      kind: 'WhileLoop',
      label: `while ${stmt.cond}`,
      children: stmt.body.map(stmtToAst),
    };
  }
  const children: AstNodeSummary[] = [
    { kind: 'Then', label: 'then', children: stmt.thenBody.map(stmtToAst) },
  ];
  for (const eb of stmt.elifBranches) {
    children.push({ kind: 'Elif', label: `elif ${eb.cond}`, children: eb.body.map(stmtToAst) });
  }
  if (stmt.elseBody.length > 0) {
    children.push({ kind: 'Else', label: 'else', children: stmt.elseBody.map(stmtToAst) });
  }
  return { kind: 'If', label: `if ${stmt.cond}`, children };
}

/**
 * Safely parses and executes a small imperative Python-like subset into an
 * explicit AST and step-by-step memory frame trace (zero eval, zero Function,
 * bounded loops & step count).
 */
export function traceProgramExecution(source: string): ProgramTraceResult {
  const normalized = normalizeProgramSource(source);
  if (!normalized) {
    return {
      ok: false,
      error: 'Enter a program snippet to trace.',
      steps: [],
      finalEnv: {},
      outputs: [],
      truncated: false,
    };
  }

  const rawLines: RawLine[] = [];
  normalized.split('\n').forEach((line, idx) => {
    const noComment = line.replace(/#.*$/, '');
    if (!noComment.trim()) return;
    const expanded = noComment.replace(/\t/g, '    ');
    const indent = expanded.length - expanded.trimStart().length;
    rawLines.push({ lineNo: idx + 1, indent, text: expanded.trim() });
  });

  if (rawLines.length === 0) {
    return {
      ok: false,
      error: 'No executable statements found.',
      steps: [],
      finalEnv: {},
      outputs: [],
      truncated: false,
    };
  }

  let body: Stmt[];
  try {
    const parsed = parseBlock(rawLines, 0, rawLines[0].indent);
    if (parsed.nextIdx < rawLines.length) {
      throw new Error(`Line ${rawLines[parsed.nextIdx].lineNo}: unexpected statement`);
    }
    body = parsed.stmts;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Syntax error',
      steps: [],
      finalEnv: {},
      outputs: [],
      truncated: false,
    };
  }

  const ast: AstNodeSummary = {
    kind: 'Program',
    label: `${body.length} statement${body.length === 1 ? '' : 's'}`,
    children: body.map(stmtToAst),
  };

  const globalEnv: Record<string, ProgramValue> = {};
  const functions = new Map<string, Extract<Stmt, { kind: 'def' }>>();
  const callStack: string[] = ['<module>'];
  const steps: ProgramTraceStep[] = [];
  const outputs: string[] = [];
  let truncated = false;

  const pushStep = (
    env: Record<string, ProgramValue>,
    partial: Omit<ProgramTraceStep, 'stepNumber' | 'env' | 'callStack'>
  ) => {
    if (steps.length >= MAX_TRACE_STEPS) {
      truncated = true;
      return false;
    }
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      env: cloneEnv(env),
      callStack: [...callStack],
    });
    return true;
  };

  let loopDepth = 0;

  interface ExecOutcome {
    ok: boolean;
    returned?: boolean;
    returnValue?: ProgramValue;
    broke?: boolean;
    continued?: boolean;
  }

  const invokeFunction = (name: string, args: ProgramValue[]): ProgramValue => {
    const fn = functions.get(name);
    if (!fn) {
      throw new Error(`Undefined function "${name}"`);
    }
    if (args.length !== fn.params.length) {
      throw new Error(`Function "${name}" expects ${fn.params.length} arg(s), got ${args.length}`);
    }
    if (callStack.length >= MAX_CALL_DEPTH) {
      throw new Error(`Maximum call depth (${MAX_CALL_DEPTH}) exceeded in "${name}"`);
    }
    const localEnv: Record<string, ProgramValue> = {};
    const paramPairs: string[] = [];
    for (let i = 0; i < fn.params.length; i++) {
      const pName = fn.params[i];
      const val = typeof args[i] === 'number' ? Number((args[i] as number).toFixed(6)) : cloneValue(args[i]);
      localEnv[pName] = val;
      paramPairs.push(`${pName}=${formatProgramValue(val)}`);
    }
    const frameLabel = `${name}(${paramPairs.join(', ')})`;
    callStack.push(frameLabel);
    pushStep(localEnv, {
      lineNo: fn.lineNo,
      statement: `enter ${frameLabel}`,
      changedVar: fn.params[0],
      changedValue: fn.params[0] ? localEnv[fn.params[0]] : undefined,
    });
    const savedLoopDepth = loopDepth;
    loopDepth = 0;
    const outcome = execBlock(fn.body, localEnv);
    loopDepth = savedLoopDepth;
    const result: ProgramValue = outcome.returned ? (outcome.returnValue ?? 0) : 0;
    callStack.pop();
    return result;
  };

  const execBlock = (stmts: Stmt[], env: Record<string, ProgramValue>): ExecOutcome => {
    for (const stmt of stmts) {
      if (truncated) return { ok: false };

      if (stmt.kind === 'def') {
        functions.set(stmt.name, stmt);
        if (!pushStep(env, { lineNo: stmt.lineNo, statement: `define ${stmt.name}(${stmt.params.join(', ')})` })) {
          return { ok: false };
        }
        continue;
      }

      if (stmt.kind === 'return') {
        if (callStack.length <= 1) {
          throw new Error(`Line ${stmt.lineNo}: "return" used outside of a function`);
        }
        const val = stmt.expr ? evalExpr(stmt.expr, env, invokeFunction) : 0;
        const normalizedVal = typeof val === 'number' ? Number(val.toFixed(6)) : val;
        if (
          !pushStep(env, {
            lineNo: stmt.lineNo,
            statement: `${stmt.raw}  (→ ${String(normalizedVal)})`,
          })
        ) {
          return { ok: false };
        }
        return { ok: true, returned: true, returnValue: normalizedVal };
      }

      if (stmt.kind === 'pass') {
        if (!pushStep(env, { lineNo: stmt.lineNo, statement: stmt.raw })) return { ok: false };
        continue;
      }

      if (stmt.kind === 'break') {
        if (loopDepth <= 0) {
          throw new Error(`Line ${stmt.lineNo}: "break" used outside of a loop`);
        }
        if (!pushStep(env, { lineNo: stmt.lineNo, statement: 'break' })) return { ok: false };
        return { ok: true, broke: true };
      }

      if (stmt.kind === 'continue') {
        if (loopDepth <= 0) {
          throw new Error(`Line ${stmt.lineNo}: "continue" used outside of a loop`);
        }
        if (!pushStep(env, { lineNo: stmt.lineNo, statement: 'continue' })) return { ok: false };
        return { ok: true, continued: true };
      }

      if (stmt.kind === 'assign') {
        const rhs = evalExpr(stmt.expr, env, invokeFunction);
        let nextVal: ProgramValue = cloneValue(rhs);
        if (stmt.op !== '=') {
          if (!(stmt.name in env)) {
            throw new Error(`Line ${stmt.lineNo}: undefined variable "${stmt.name}" for ${stmt.op}`);
          }
          const existing = env[stmt.name];
          if (
            Array.isArray(existing) ||
            Array.isArray(rhs) ||
            isProgramDict(existing) ||
            isProgramDict(rhs) ||
            typeof existing === 'string' ||
            typeof rhs === 'string'
          ) {
            throw new Error(`Line ${stmt.lineNo}: compound operator ${stmt.op} requires numeric values`);
          }
          const cur = typeof existing === 'boolean' ? (existing ? 1 : 0) : existing;
          const delta = typeof rhs === 'boolean' ? (rhs ? 1 : 0) : rhs;
          nextVal = stmt.op === '+=' ? cur + delta : stmt.op === '-=' ? cur - delta : cur * delta;
        }
        env[stmt.name] = typeof nextVal === 'number' ? Number(nextVal.toFixed(6)) : nextVal;
        if (
          !pushStep(env, {
            lineNo: stmt.lineNo,
            statement: stmt.raw,
            changedVar: stmt.name,
            changedValue: cloneValue(env[stmt.name]),
          })
        ) {
          return { ok: false };
        }
        continue;
      }

      if (stmt.kind === 'index_assign') {
        const container = env[stmt.name];
        if (isProgramDict(container)) {
          const keyVal = evalExpr(stmt.indexExpr, env, invokeFunction);
          if (typeof keyVal !== 'string' && typeof keyVal !== 'number') {
            throw new Error(`Line ${stmt.lineNo}: dictionary key must be a string or number`);
          }
          const key = String(keyVal);
          const rhs = evalExpr(stmt.expr, env, invokeFunction);
          if (Array.isArray(rhs) || isProgramDict(rhs)) {
            throw new Error(`Line ${stmt.lineNo}: nested lists or dicts are not supported`);
          }
          let nextScalar: ProgramScalar = rhs;
          if (stmt.op !== '=') {
            if (!(key in container)) {
              throw new Error(`Line ${stmt.lineNo}: KeyError: key ${JSON.stringify(key)} not found in "${stmt.name}"`);
            }
            const existing = container[key];
            if (typeof existing === 'string' || typeof rhs === 'string') {
              throw new Error(`Line ${stmt.lineNo}: compound operator ${stmt.op} requires numeric values`);
            }
            const cur = typeof existing === 'boolean' ? (existing ? 1 : 0) : existing;
            const delta = typeof rhs === 'boolean' ? (rhs ? 1 : 0) : rhs;
            nextScalar = stmt.op === '+=' ? cur + delta : stmt.op === '-=' ? cur - delta : cur * delta;
          } else if (!(key in container) && Object.keys(container).length >= MAX_DICT_KEYS) {
            throw new Error(`Line ${stmt.lineNo}: maximum dict key count (${MAX_DICT_KEYS}) exceeded`);
          }
          container[key] = typeof nextScalar === 'number' ? Number(nextScalar.toFixed(6)) : nextScalar;
          if (
            !pushStep(env, {
              lineNo: stmt.lineNo,
              statement: stmt.raw,
              changedVar: stmt.name,
              changedValue: cloneValue(container),
            })
          ) {
            return { ok: false };
          }
          continue;
        }
        if (!Array.isArray(container)) {
          throw new Error(`Line ${stmt.lineNo}: "${stmt.name}" is not a list or dict`);
        }
        const idxVal = evalExpr(stmt.indexExpr, env, invokeFunction);
        if (typeof idxVal !== 'number' || !Number.isInteger(idxVal)) {
          throw new Error(`Line ${stmt.lineNo}: list index must be an integer`);
        }
        const resolved = idxVal < 0 ? container.length + idxVal : idxVal;
        if (resolved < 0 || resolved >= container.length) {
          throw new Error(`Line ${stmt.lineNo}: IndexError: index ${idxVal} out of range for "${stmt.name}"`);
        }
        const rhs = evalExpr(stmt.expr, env, invokeFunction);
        if (Array.isArray(rhs) || isProgramDict(rhs)) {
          throw new Error(`Line ${stmt.lineNo}: nested lists or dicts are not supported`);
        }
        let nextScalar: ProgramScalar = rhs;
        if (stmt.op !== '=') {
          const existing = container[resolved];
          if (typeof existing === 'string' || typeof rhs === 'string') {
            throw new Error(`Line ${stmt.lineNo}: compound operator ${stmt.op} requires numeric values`);
          }
          const cur = typeof existing === 'boolean' ? (existing ? 1 : 0) : existing;
          const delta = typeof rhs === 'boolean' ? (rhs ? 1 : 0) : rhs;
          nextScalar = stmt.op === '+=' ? cur + delta : stmt.op === '-=' ? cur - delta : cur * delta;
        }
        container[resolved] = typeof nextScalar === 'number' ? Number(nextScalar.toFixed(6)) : nextScalar;
        if (
          !pushStep(env, {
            lineNo: stmt.lineNo,
            statement: stmt.raw,
            changedVar: stmt.name,
            changedValue: cloneValue(container),
          })
        ) {
          return { ok: false };
        }
        continue;
      }

      if (stmt.kind === 'append') {
        const arr = env[stmt.name];
        if (!Array.isArray(arr)) {
          throw new Error(`Line ${stmt.lineNo}: "${stmt.name}" is not a list`);
        }
        if (arr.length >= MAX_LIST_LENGTH) {
          throw new Error(`Line ${stmt.lineNo}: maximum list length (${MAX_LIST_LENGTH}) exceeded`);
        }
        const val = evalExpr(stmt.expr, env, invokeFunction);
        if (Array.isArray(val) || isProgramDict(val)) {
          throw new Error(`Line ${stmt.lineNo}: nested lists or dicts are not supported`);
        }
        arr.push(typeof val === 'number' ? Number(val.toFixed(6)) : val);
        if (
          !pushStep(env, {
            lineNo: stmt.lineNo,
            statement: stmt.raw,
            changedVar: stmt.name,
            changedValue: cloneValue(arr),
          })
        ) {
          return { ok: false };
        }
        continue;
      }

      if (stmt.kind === 'print') {
        const vals = stmt.args.map((a) => formatProgramValue(evalExpr(a, env, invokeFunction)));
        const text = vals.join(' ');
        outputs.push(text);
        if (!pushStep(env, { lineNo: stmt.lineNo, statement: stmt.raw, output: text })) return { ok: false };
        continue;
      }

      if (stmt.kind === 'if') {
        const condVal = Boolean(evalExpr(stmt.cond, env, invokeFunction));
        if (!pushStep(env, { lineNo: stmt.lineNo, statement: stmt.raw, branchTaken: condVal })) return { ok: false };
        if (condVal) {
          const res = execBlock(stmt.thenBody, env);
          if (!res.ok || res.returned || res.broke || res.continued) return res;
          continue;
        }
        let matched = false;
        for (const eb of stmt.elifBranches) {
          const elifVal = Boolean(evalExpr(eb.cond, env, invokeFunction));
          if (!pushStep(env, { lineNo: eb.lineNo, statement: eb.raw, branchTaken: elifVal })) return { ok: false };
          if (elifVal) {
            const res = execBlock(eb.body, env);
            if (!res.ok || res.returned || res.broke || res.continued) return res;
            matched = true;
            break;
          }
        }
        if (!matched && stmt.elseBody.length > 0) {
          const res = execBlock(stmt.elseBody, env);
          if (!res.ok || res.returned || res.broke || res.continued) return res;
        }
        continue;
      }

      if (stmt.kind === 'for') {
        const evalArgs = stmt.rangeArgs.map((a) => {
          const v = evalExpr(a, env, invokeFunction);
          if (typeof v !== 'number') throw new Error(`Line ${stmt.lineNo}: range() requires numeric bounds`);
          return Math.trunc(v);
        });
        let start = 0;
        let stop = 0;
        let step = 1;
        if (evalArgs.length === 1) {
          stop = evalArgs[0];
        } else if (evalArgs.length === 2) {
          start = evalArgs[0];
          stop = evalArgs[1];
        } else if (evalArgs.length === 3) {
          start = evalArgs[0];
          stop = evalArgs[1];
          step = evalArgs[2];
        } else {
          throw new Error(`Line ${stmt.lineNo}: range() accepts 1 to 3 arguments`);
        }
        if (step === 0) throw new Error(`Line ${stmt.lineNo}: range() step must not be zero`);

        let iters = 0;
        loopDepth += 1;
        try {
          for (let val = start; step > 0 ? val < stop : val > stop; val += step) {
            if (iters >= MAX_LOOP_ITERS) {
              truncated = true;
              return { ok: false };
            }
            iters += 1;
            env[stmt.varName] = val;
            if (
              !pushStep(env, {
                lineNo: stmt.lineNo,
                statement: `${stmt.varName} = ${val}  (${stmt.raw})`,
                changedVar: stmt.varName,
                changedValue: val,
              })
            ) {
              return { ok: false };
            }
            const res = execBlock(stmt.body, env);
            if (!res.ok || res.returned) return res;
            if (res.broke) break;
            if (res.continued) continue;
          }
        } finally {
          loopDepth -= 1;
        }
        continue;
      }

      if (stmt.kind === 'for_each') {
        const iterVal = evalExpr(stmt.iterableExpr, env, invokeFunction);
        let snapshot: ProgramScalar[];
        if (Array.isArray(iterVal)) {
          snapshot = [...iterVal];
        } else if (isProgramDict(iterVal)) {
          snapshot = Object.keys(iterVal);
        } else {
          throw new Error(`Line ${stmt.lineNo}: "${stmt.iterableExpr}" is not iterable (expected a list or dict)`);
        }
        let iters = 0;
        loopDepth += 1;
        try {
          for (const item of snapshot) {
            if (iters >= MAX_LOOP_ITERS) {
              truncated = true;
              return { ok: false };
            }
            iters += 1;
            env[stmt.varName] = item;
            if (
              !pushStep(env, {
                lineNo: stmt.lineNo,
                statement: `${stmt.varName} = ${formatProgramValue(item)}  (${stmt.raw})`,
                changedVar: stmt.varName,
                changedValue: item,
              })
            ) {
              return { ok: false };
            }
            const res = execBlock(stmt.body, env);
            if (!res.ok || res.returned) return res;
            if (res.broke) break;
            if (res.continued) continue;
          }
        } finally {
          loopDepth -= 1;
        }
        continue;
      }

      if (stmt.kind === 'while') {
        let iters = 0;
        loopDepth += 1;
        try {
          while (true) {
            const condVal = Boolean(evalExpr(stmt.cond, env, invokeFunction));
            if (!pushStep(env, { lineNo: stmt.lineNo, statement: stmt.raw, branchTaken: condVal })) return { ok: false };
            if (!condVal) break;
            if (iters >= MAX_LOOP_ITERS) {
              truncated = true;
              return { ok: false };
            }
            iters += 1;
            const res = execBlock(stmt.body, env);
            if (!res.ok || res.returned) return res;
            if (res.broke) break;
            if (res.continued) continue;
          }
        } finally {
          loopDepth -= 1;
        }
      }
    }
    return { ok: true };
  };

  try {
    execBlock(body, globalEnv);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Runtime error',
      ast,
      steps,
      finalEnv: cloneEnv(globalEnv),
      outputs,
      truncated,
    };
  }

  return {
    ok: true,
    ast,
    steps,
    finalEnv: cloneEnv(globalEnv),
    outputs,
    truncated,
  };
}
