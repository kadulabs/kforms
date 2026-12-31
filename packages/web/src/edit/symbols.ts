import { gap } from '../formulas/gap.ts'
import { messages } from '../messages.ts'

const names = messages.edit.properties.rich.formula.symbols

export type SymbolName = keyof typeof names

export interface MathSymbol {
  name: SymbolName
  /** What it writes. The first gap is where it goes on being written. */
  math: string
  /** What is seen in its button, if it is not what it writes. */
  face?: string
  size?: 'wide' | 'small'
}

const tex = String.raw
const by = (name: SymbolName, math: string, more?: Omit<MathSymbol, 'name' | 'math'>): MathSymbol => ({
  name,
  math,
  ...more,
})

const not = by('notEqual', tex`\neq`)
const almost = by('almostEqual', tex`\approx`)
const compare = [
  by('less', '<'),
  by('greater', '>'),
  by('lessOrEqual', tex`\leq`),
  by('greaterOrEqual', tex`\geq`),
]
const pi = by('pi', tex`\pi`)
const alpha = by('alpha', tex`\alpha`)
const toTheRight = by('toTheRight', tex`\to`)
const isIn = by('isIn', tex`\in`)
const reals = by('reals', tex`\mathbb{R}`)

/** By groups. The first one has the most common ones, also if they are in another one. */
export const symbols = {
  basic: [
    by('fraction', tex`\frac{${gap}}{${gap}}`),
    by('power', `^{${gap}}`, { face: `${gap}^${gap}` }),
    by('subscript', `_{${gap}}`, { face: `${gap}_${gap}` }),
    by('powerAndSubscript', `_{${gap}}^{${gap}}`, { face: `${gap}_${gap}^${gap}` }),
    by('squareRoot', tex`\sqrt{${gap}}`),
    by('root', tex`\sqrt[${gap}]{${gap}}`, { size: 'small' }),
    by('parentheses', tex`\left( ${gap} \right)`, { face: `(${gap})`, size: 'wide' }),
    by('absoluteValue', tex`\lvert ${gap} \rvert`),
    by('vector', tex`\vec{${gap}}`),
    by('bar', tex`\overline{${gap}}`),
    by('prime', "'", { face: `${gap}'` }),
    by('plusMinus', tex`\pm`),
    by('minusPlus', tex`\mp`),
    by('times', tex`\times`),
    by('dot', tex`\cdot`),
    by('divided', tex`\div`),
    by('infinity', tex`\infty`),
    by('degrees', tex`\degree`),
    by('percent', tex`\%`),
    by('dots', tex`\dots`),
    by('angle', tex`\angle`),
    by('parallel', tex`\parallel`),
    by('therefore', tex`\therefore`),
    by('equal', '='),
    not,
    almost,
    ...compare,
    pi,
    alpha,
    toTheRight,
    isIn,
    reals,
  ],
  calculus: [
    by('sum', tex`\sum`),
    by('sumWithLimits', tex`\sum_{${gap}}^{${gap}}`, { size: 'small' }),
    by('productWithLimits', tex`\prod_{${gap}}^{${gap}}`, { size: 'small' }),
    by('integral', tex`\int`),
    by('integralWithLimits', tex`\int_{${gap}}^{${gap}}`, { size: 'small' }),
    by('doubleIntegral', tex`\iint`),
    by('limit', tex`\lim_{${gap}}`, { size: 'small', face: tex`\displaystyle\lim_{${gap}}` }),
    by('derivative', tex`\frac{d}{dx}`),
    by('partialDerivative', tex`\frac{\partial}{\partial x}`),
    by('partial', tex`\partial`),
    by('gradient', tex`\nabla`),
    by('differential', tex`\,dx`),
    by('sine', tex`\sen`, { size: 'small' }),
    by('cosine', tex`\cos`, { size: 'small' }),
    by('tangent', tex`\tan`, { size: 'small' }),
    by('naturalLogarithm', tex`\ln`, { size: 'small' }),
    by('logarithm', tex`\log`, { size: 'small' }),
    by('maximum', tex`\max`, { size: 'small' }),
    by('matrix', tex`\begin{pmatrix} ${gap} & ${gap} \\ ${gap} & ${gap} \end{pmatrix}`, {
      size: 'wide',
    }),
    by('cases', tex`\begin{cases} ${gap} & ${gap} \\ ${gap} & ${gap} \end{cases}`, { size: 'wide' }),
  ],
  greek: [
    alpha,
    by('beta', tex`\beta`),
    by('gamma', tex`\gamma`),
    by('delta', tex`\delta`),
    by('epsilon', tex`\varepsilon`),
    by('zeta', tex`\zeta`),
    by('eta', tex`\eta`),
    by('theta', tex`\theta`),
    by('kappa', tex`\kappa`),
    by('lambda', tex`\lambda`),
    by('mu', tex`\mu`),
    by('nu', tex`\nu`),
    by('xi', tex`\xi`),
    pi,
    by('rho', tex`\rho`),
    by('sigma', tex`\sigma`),
    by('tau', tex`\tau`),
    by('upsilon', tex`\upsilon`),
    by('phi', tex`\varphi`),
    by('chi', tex`\chi`),
    by('psi', tex`\psi`),
    by('omega', tex`\omega`),
    by('capitalGamma', tex`\Gamma`),
    by('capitalDelta', tex`\Delta`),
    by('capitalTheta', tex`\Theta`),
    by('capitalLambda', tex`\Lambda`),
    by('capitalXi', tex`\Xi`),
    by('capitalPi', tex`\Pi`),
    by('capitalSigma', tex`\Sigma`),
    by('capitalPhi', tex`\Phi`),
    by('capitalPsi', tex`\Psi`),
    by('capitalOmega', tex`\Omega`),
  ],
  compare: [
    not,
    almost,
    by('equivalent', tex`\equiv`),
    by('congruent', tex`\cong`),
    by('similar', tex`\sim`),
    by('proportional', tex`\propto`),
    ...compare,
    by('muchLess', tex`\ll`),
    by('muchGreater', tex`\gg`),
  ],
  arrows: [
    toTheRight,
    by('toTheLeft', tex`\leftarrow`),
    by('toBothSides', tex`\leftrightarrow`),
    by('up', tex`\uparrow`),
    by('down', tex`\downarrow`),
    by('mapsTo', tex`\mapsto`),
    by('implies', tex`\Rightarrow`),
    by('impliedBy', tex`\Leftarrow`),
    by('ifAndOnlyIf', tex`\Leftrightarrow`),
    by('equilibrium', tex`\rightleftharpoons`),
    by('grows', tex`\nearrow`),
    by('decreases', tex`\searrow`),
  ],
  sets: [
    isIn,
    by('isNotIn', tex`\notin`),
    by('subset', tex`\subset`),
    by('subsetOrEqual', tex`\subseteq`),
    by('notSubset', tex`\not\subset`),
    by('superset', tex`\supset`),
    by('union', tex`\cup`),
    by('intersection', tex`\cap`),
    by('empty', tex`\emptyset`),
    by('forAll', tex`\forall`),
    by('exists', tex`\exists`),
    by('doesNotExist', tex`\nexists`),
    by('and', tex`\land`),
    by('or', tex`\lor`),
    by('no', tex`\lnot`),
    by('naturals', tex`\mathbb{N}`),
    by('integers', tex`\mathbb{Z}`),
    by('rationals', tex`\mathbb{Q}`),
    reals,
    by('complexes', tex`\mathbb{C}`),
  ],
} satisfies Record<string, MathSymbol[]>

export type GroupName = keyof typeof symbols

export interface Place {
  text: string
  from: number
  to: number
}

/** What is there after writing a symbol where the caret is. What was selected is what it takes. */
export function withSymbol({ text, from, to }: Place, { math }: MathSymbol): Place & { added: string } {
  const [before, chosen, after] = [text.slice(0, from), text.slice(from, to), text.slice(to)]
  // A power is of something.
  const isAlone = /^[_^']/.test(math) && !/[\w)}\]'!]\s*$/.test(before) && chosen === ''
  let added = `${isAlone ? gap : ''}${math}`
  if (chosen && chosen !== gap)
    added = /^[_^']/.test(math)
      ? `${chosen.length > 1 ? `{${chosen}}` : chosen}${math}`
      : added.replace(gap, () => chosen)
  // Without a space, the letter that follows it would be of its name.
  if (/\\[a-z]+$/i.test(added) && !/^[\s\\{}_^]/.test(after)) added += ' '
  const next = added.indexOf(gap)
  const caret = from + (next < 0 ? added.length : next)
  return {
    text: before + added + after,
    added,
    from: caret,
    to: caret + (next < 0 ? 0 : gap.length),
  }
}

/** The next one that is still to be filled, or the one before. */
export function gapFrom({ text, from, to }: Place, isBack: boolean): number | undefined {
  const at = isBack ? (from > 0 ? text.lastIndexOf(gap, from - 1) : -1) : text.indexOf(gap, to)
  return at < 0 ? undefined : at
}
