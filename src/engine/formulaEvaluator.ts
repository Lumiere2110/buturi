import type { AdvancedConfig, FormulaToken } from '../types/physics';

export interface FormulaEvalOutput {
  valid: boolean;
  value: number | null;
  error: string | null;
  normalized: string;
  displayText: string;
}

interface ParsedExprResult {
  ok: boolean;
  value: number;
  error?: string;
}

/**
 * Safe recursive-descent arithmetic evaluator for token arrays (no eval/Function).
 * Supports +, -, *, / and unary +/-.
 */
function evaluateArithmeticTokens(
  tokens: FormulaToken[],
  values: Record<string, number>,
): ParsedExprResult {
  if (tokens.length === 0) {
    return { ok: false, value: 0, error: '式の片側が空になっています。' };
  }

  let idx = 0;

  function peek(): FormulaToken | undefined {
    return tokens[idx];
  }

  function consume(): FormulaToken {
    return tokens[idx++];
  }

  function parseExpression(): ParsedExprResult {
    let left = parseTerm();
    if (!left.ok) return left;

    while (idx < tokens.length) {
      const tok = peek();
      if (tok && (tok.id === 'plus' || tok.id === 'minus')) {
        consume();
        const right = parseTerm();
        if (!right.ok) return right;
        left = {
          ok: true,
          value: tok.id === 'plus' ? left.value + right.value : left.value - right.value,
        };
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): ParsedExprResult {
    let left = parseUnary();
    if (!left.ok) return left;

    while (idx < tokens.length) {
      const tok = peek();
      if (tok && (tok.id === 'mul' || tok.id === 'div')) {
        consume();
        const right = parseUnary();
        if (!right.ok) return right;
        if (tok.id === 'div') {
          if (Math.abs(right.value) < 1e-9) {
            return { ok: false, value: 0, error: '0 で割ることはできません。' };
          }
          left = { ok: true, value: left.value / right.value };
        } else {
          left = { ok: true, value: left.value * right.value };
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): ParsedExprResult {
    const tok = peek();
    if (!tok) {
      return { ok: false, value: 0, error: '演算子の後ろに記号や数値が必要です。' };
    }
    if (tok.id === 'plus') {
      consume();
      return parseUnary();
    }
    if (tok.id === 'minus') {
      consume();
      const inner = parseUnary();
      if (!inner.ok) return inner;
      return { ok: true, value: -inner.value };
    }
    return parsePrimary();
  }

  function parsePrimary(): ParsedExprResult {
    const tok = peek();
    if (!tok) {
      return { ok: false, value: 0, error: '式が途中で終わっています。' };
    }
    if (tok.type === 'number') {
      consume();
      const num = Number(tok.label);
      if (Number.isNaN(num)) {
        return { ok: false, value: 0, error: `数値「${tok.label}」を解釈できません。` };
      }
      return { ok: true, value: num };
    }
    if (tok.type === 'variable') {
      consume();
      const key = tok.valueKey ?? tok.id;
      if (!(key in values)) {
        return { ok: false, value: 0, error: `記号「${tok.label}」は右辺に置けません。` };
      }
      return { ok: true, value: values[key] };
    }
    return {
      ok: false,
      value: 0,
      error: `演算子「${tok.label}」の位置が正しくありません。`,
    };
  }

  const res = parseExpression();
  if (!res.ok) return res;

  if (idx < tokens.length) {
    return {
      ok: false,
      value: 0,
      error: `「${tokens[idx].label}」の前に演算子（×, +, - など）が必要です。`,
    };
  }
  return res;
}

function normalizeTokenKey(tok: FormulaToken): string {
  switch (tok.id) {
    case 'eq':
      return '=';
    case 'mul':
      return '*';
    case 'div':
      return '/';
    case 'plus':
      return '+';
    case 'minus':
      return '-';
    case 'zero':
      return '0';
    default:
      return tok.valueKey ?? tok.id;
  }
}

/**
 * Check if one side of the equation is a simple linear target term:
 * e.g. `a`, `m × a`, `a × m`, or `x`. Returns multiplier coefficient or null.
 */
function extractTargetCoefficient(
  side: FormulaToken[],
  targetVar: 'a' | 'x',
  values: Record<string, number>,
): number | null {
  if (side.length === 1 && side[0].id === targetVar) {
    return 1;
  }
  if (side.length === 3 && side[1].id === 'mul') {
    const [first, , third] = side;
    if (first.id === targetVar && third.type === 'variable' && third.valueKey && third.valueKey in values) {
      return values[third.valueKey];
    }
    if (third.id === targetVar && first.type === 'variable' && first.valueKey && first.valueKey in values) {
      return values[first.valueKey];
    }
  }
  return null;
}

/**
 * Evaluates a player-built symbolic formula for the stage's target variable (`a` or `x`).
 * Crucially, physically WRONG formulas (e.g. `m × a = mg sinθ + f`) still evaluate cleanly
 * so the 2D physics simulation can run with the player's faulty hypothesis!
 */
export function evaluatePlayerFormula(
  tokenIds: string[],
  config: AdvancedConfig,
): FormulaEvalOutput {
  const tokenMap = new Map(config.tokenBank.map((t) => [t.id, t]));
  const tokens: FormulaToken[] = tokenIds
    .map((id) => tokenMap.get(id))
    .filter((t): t is FormulaToken => Boolean(t));

  const displayText = tokens.map((t) => t.label).join(' ');
  const normalized = tokens.map(normalizeTokenKey).join('');

  if (tokens.length === 0) {
    return {
      valid: false,
      value: null,
      error: 'パーツを選んで関係式を組み立ててください。',
      normalized,
      displayText,
    };
  }

  const eqIndices = tokens
    .map((t, i) => (t.id === 'eq' ? i : -1))
    .filter((i) => i >= 0);

  if (eqIndices.length === 0) {
    return {
      valid: false,
      value: null,
      error: '等号「=」を含む関係式にしてください。',
      normalized,
      displayText,
    };
  }

  if (eqIndices.length > 1) {
    return {
      valid: false,
      value: null,
      error: '等号「=」は 1 つだけ使ってください。',
      normalized,
      displayText,
    };
  }

  const eqIdx = eqIndices[0];
  const lhs = tokens.slice(0, eqIdx);
  const rhs = tokens.slice(eqIdx + 1);

  if (lhs.length === 0 || rhs.length === 0) {
    return {
      valid: false,
      value: null,
      error: '「=」の左辺と右辺の両方に式を入れてください。',
      normalized,
      displayText,
    };
  }

  const target = config.targetVariable;
  const lhsHasTarget = lhs.some((t) => t.id === target);
  const rhsHasTarget = rhs.some((t) => t.id === target);

  if (!lhsHasTarget && !rhsHasTarget) {
    return {
      valid: false,
      value: null,
      error: `求めたい記号「${target}」を式に含めてください。`,
      normalized,
      displayText,
    };
  }
  if (lhsHasTarget && rhsHasTarget) {
    return {
      valid: false,
      value: null,
      error: `「${target}」は左辺か右辺のどちらか片方に置いてください。`,
      normalized,
      displayText,
    };
  }

  const targetSide = lhsHasTarget ? lhs : rhs;
  const exprSide = lhsHasTarget ? rhs : lhs;

  const coeff = extractTargetCoefficient(targetSide, target, config.variableValues);
  if (coeff === null || Math.abs(coeff) < 1e-9) {
    return {
      valid: false,
      value: null,
      error:
        target === 'a'
          ? '左辺は「m × a」または「a」の形にしてください。'
          : '左辺は「x」の形にしてください。',
      normalized,
      displayText,
    };
  }

  const exprResult = evaluateArithmeticTokens(exprSide, config.variableValues);
  if (!exprResult.ok) {
    return {
      valid: false,
      value: null,
      error: exprResult.error ?? '式の形を確認してください。',
      normalized,
      displayText,
    };
  }

  const solved = exprResult.value / coeff;
  return {
    valid: true,
    value: Number(solved.toFixed(3)),
    error: null,
    normalized,
    displayText,
  };
}
