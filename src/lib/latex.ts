// LaTeX → Unicode — formulalarni internetsiz, darhol ko'rsatish uchun.
//   \frac{1}{2} → 1⁄2,  x^2 → x²,  \sqrt{x} → √x,  \int_0^1 → ∫₀¹,  \alpha → α
// Juda murakkab formulalar (matritsa, ko'p qavatli kasr) chiziqli ko'rinishda chiqadi.

const SYMBOLS: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡',
  infty: '∞', int: '∫', iint: '∬', oint: '∮', sum: '∑', prod: '∏', partial: '∂', nabla: '∇', to: '→', rightarrow: '→', leftarrow: '←',
  Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', iff: '⇔', implies: '⇒', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆',
  cup: '∪', cap: '∩', emptyset: '∅', forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨', angle: '∠', perp: '⊥', parallel: '∥',
  degree: '°', circ: '°', ldots: '…', cdots: '⋯', dots: '…', lim: 'lim', sin: 'sin', cos: 'cos', tan: 'tan', cot: 'cot', log: 'log',
  ln: 'ln', exp: 'exp', max: 'max', min: 'min', quad: '  ', qquad: '    ', ',': ' ', ';': ' ', '!': '', ' ': ' ', '{': '{', '}': '}', '%': '%',
  mathbb: '', mathrm: '', mathbf: '', text: '', operatorname: '', displaystyle: '', left: '', right: '', big: '', Big: '',
};

const FUNCTIONS = new Set(['lim', 'sin', 'cos', 'tan', 'cot', 'log', 'ln', 'exp', 'max', 'min', 'quad', 'qquad', 'text', 'mathrm']);

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', x: 'ˣ', y: 'ʸ', k: 'ᵏ', m: 'ᵐ', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', t: 'ᵗ', '∞': '^∞', '*': '*' };
const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', n: 'ₙ', i: 'ᵢ', x: 'ₓ', k: 'ₖ', m: 'ₘ', a: 'ₐ', e: 'ₑ', o: 'ₒ', t: 'ₜ', j: 'ⱼ' };

// {…} yoki bitta belgi/buyruqni o'qiydi
function readArg(s: string, i: number): [string, number] {
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
    }
    return [s.slice(i + 1), s.length];
  }
  if (s[i] === '\\') {
    const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
    if (m) return [m[0], i + m[0].length];
  }
  return [s[i] ?? '', i + 1];
}

function script(text: string, map: Record<string, string>, fallback: string): string {
  const chars = [...text];
  if (chars.length > 0 && chars.every((c) => map[c])) return chars.map((c) => map[c]).join('');
  return `${fallback}(${text})`;
}

const wrap = (x: string) => (x.length > 1 && /[+\-−·×/ ]/.test(x) ? `(${x})` : x);

export function latexToUnicode(input: string): string {
  let out = '';
  let i = 0;
  const s = input;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
      const cmd = m ? m[1] : '';
      i += m ? m[0].length : 1;
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        const [a, i1] = readArg(s, i);
        const [b, i2] = readArg(s, i1);
        i = i2;
        out += `${wrap(latexToUnicode(a))}⁄${wrap(latexToUnicode(b))}`;
      } else if (cmd === 'sqrt') {
        let n = '';
        if (s[i] === '[') {
          const close = s.indexOf(']', i);
          n = s.slice(i + 1, close);
          i = close + 1;
        }
        const [a, i1] = readArg(s, i);
        i = i1;
        const inner = latexToUnicode(a);
        out += `${n ? script(n, SUP, '^') : ''}√${inner.length > 1 ? `(${inner})` : inner}`;
      } else if (cmd === 'text' || cmd === 'mathrm' || cmd === 'mathbf' || cmd === 'operatorname' || cmd === 'mathbb') {
        const [a, i1] = readArg(s, i);
        i = i1;
        out += cmd === 'mathbb' ? ({ R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ' }[a] ?? a) : latexToUnicode(a);
      } else if (cmd === 'vec' || cmd === 'overline' || cmd === 'bar' || cmd === 'hat') {
        const [a, i1] = readArg(s, i);
        i = i1;
        out += latexToUnicode(a) + (cmd === 'vec' ? '⃗' : cmd === 'hat' ? '̂' : '̄');
      } else if (cmd in SYMBOLS) {
        out += SYMBOLS[cmd];
        // LaTeX'da belgidan keyingi bo'sh joy yozilmaydi: \Delta U → ΔU (lekin \sin x — funksiya nomidan keyin qoladi)
        if (!FUNCTIONS.has(cmd) && s[i] === ' ' && /[A-Za-z]/.test(s[i + 1] ?? '')) i++;
      } else {
        out += cmd; // noma'lum buyruq — nomini yozamiz
      }
    } else if (ch === '^' || ch === '_') {
      const [a, i1] = readArg(s, i + 1);
      i = i1;
      const inner = latexToUnicode(a);
      out += ch === '^' ? script(inner, SUP, '^') : script(inner, SUB, '_');
    } else if (ch === '{' || ch === '}') {
      i++;
    } else if (ch === '&') {
      out += '  ';
      i++;
    } else if (ch === '*') {
      out += '·';
      i++;
    } else {
      out += ch;
      i++;
    }
  }
  return out.replace(/\s{3,}/g, '  ');
}
