import { describe, expect, test } from 'vitest'
import { gapFrom, type MathSymbol, symbols, withSymbol } from '../src/edit/symbols.ts'
import { aloud } from '../src/formulas/aloud.ts'
import { drawnAs, mistakeIn } from '../src/formulas/draw.ts'

const tex = String.raw

describe('how a formula is said', () => {
  test.each([
    [tex`x^2 - 4x + 5 = 0`, 'x al cuadrado menos 4 x más 5 igual a 0'],
    [
      tex`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
      'x igual a fracción de numerador menos b más menos raíz cuadrada de b al cuadrado menos 4 a c y denominador 2 a',
    ],
    [tex`\left(\frac12\right)^3`, 'abre paréntesis 1 entre 2 cierra paréntesis al cubo'],
    ['e^{x+1} + 2', 'e elevado a x más 1, más 2'],
    ['a^{-1} b^n', 'a elevado a menos 1 b elevado a n'],
    ['x_1^2 + H_2O', 'x sub 1 al cuadrado más H sub 2 O'],
    [tex`\sqrt[3]{x} + \sqrt[n]{x}`, 'raíz cúbica de x más raíz de índice n de x'],
    [tex`f(x) + f'(x) + g''(x)`, 'f de x más f prima de x más g segunda de x'],
    [tex`\sen^2 x + \cos^2 x = 1`, 'seno al cuadrado de x más coseno al cuadrado de x igual a 1'],
    [tex`\log_2 8 = 3`, 'logaritmo en base 2 de 8 igual a 3'],
    [tex`\lim_{x \to 0} f(x)`, 'límite cuando x tiende a 0 de f de x'],
    [tex`\sum_{k=1}^{n} k^2`, 'suma desde k igual a 1 hasta n de k al cuadrado'],
    [tex`\int_0^1 x^2\,dx`, 'integral desde 0 hasta 1 de x al cuadrado diferencial de x'],
    [tex`\frac{d}{dx} x^2`, 'derivada respecto de x de x al cuadrado'],
    [tex`\frac{\partial^2 f}{\partial x^2}`, 'segunda derivada parcial de f respecto de x'],
    [tex`|x + 1| = \lvert y \rvert`, 'valor absoluto de x más 1, igual a valor absoluto de y'],
    [tex`\vec{v} \cdot \overline{AB}`, 'el vector v por A B con una barra encima'],
    [tex`\binom{n}{k}`, 'n sobre k'],
    [tex`\begin{pmatrix}1&2\\3&4\end{pmatrix}`, 'matriz de 2 filas: 1, 2; 3, 4'],
    [
      tex`\begin{cases}x&x>0\\-x&x<0\end{cases}`,
      'llave de 2 líneas: x, x mayor que 0; menos x, x menor que 0',
    ],
    [tex`\forall x \in \mathbb{R}`, 'para todo x pertenece a los números reales'],
    [tex`90\degree`, '90 grados'],
    [tex`3,5 \times 10\%`, '3,5 por 10 por ciento'],
    [tex`\pi r^2 \approx \text{área}`, 'pi r al cuadrado aproximadamente igual a área'],
    ['', ''],
  ])('%s', (math, words) => {
    expect(aloud(drawnAs(math))).toBe(words)
  })
})

test('what is wrong in one is found', () => {
  expect(mistakeIn(tex`\frac{a}{b}`)).toBeUndefined()
  // In LaTeX the rest of the line would be a note.
  expect(drawnAs('50%')).toContain('%')
  for (const [math, mistake] of [
    [tex`\raiz{3}`, { code: 'unknown', detail: tex`\raiz` }],
    [tex`\href{https://example.org}{x}`, { code: 'unknown', detail: tex`\href` }],
    [tex`\begin{foo}\end{foo}`, { code: 'unknown-block', detail: 'foo' }],
    ['x^', { code: 'without-its-part', detail: '^' }],
    [tex`\frac{a+b}{2`, { code: 'open-brace' }],
    [tex`\frac{1}`, { code: 'incomplete' }],
    ['a}', { code: 'extra-brace' }],
    ['a & b', { code: 'extra', detail: '&' }],
    [tex`\left( x`, { code: 'open-bracket' }],
    [tex`\begin{pmatrix} a`, { code: 'open-block' }],
    ['x_1_2', { code: 'twice' }],
    ['$x$', { code: 'not-here', detail: '$' }],
    ['\\', { code: 'other' }],
  ] as const)
    expect(mistakeIn(math), math).toEqual(mistake)
})

describe('the symbols', () => {
  const all: MathSymbol[] = Object.values(symbols).flat()
  const find = (name: string) => all.find((each) => each.name === name)!
  /** `[` and `]` are around what is selected. */
  const write = (written: string, name: string) => {
    const from = written.indexOf('[')
    const text = written.replace(/[[\]]/g, '')
    const next = withSymbol({ text, from, to: written.indexOf(']') - 1 }, find(name))
    return `${next.text.slice(0, next.from)}[${next.text.slice(next.from, next.to)}]${next.text.slice(next.to)}`
  }

  test('all of them can be drawn', () => {
    for (const { math, face = math } of all) {
      expect(mistakeIn(`x${math}`), math).toBeUndefined()
      expect(mistakeIn(face), face).toBeUndefined()
    }
  })

  test('go where the caret is, and what was selected goes inside', () => {
    expect(write('1 + []', 'fraction')).toBe(tex`1 + \frac{[□]}{□}`)
    expect(write('[a+b]', 'fraction')).toBe(tex`\frac{a+b}{[□]}`)
    expect(write(tex`\frac{[□]}{2}`, 'squareRoot')).toBe(tex`\frac{\sqrt{[□]}}{2}`)
    expect(write('x[]', 'power')).toBe('x^{[□]}')
    expect(write('1 + []', 'power')).toBe('1 + [□]^{□}')
    expect(write('[a+b]', 'power')).toBe('{a+b}^{[□]}')
    // Its name does not take the letter that follows it.
    expect(write('2[]r', 'pi')).toBe(tex`2\pi []r`)
    expect(write('[]', 'integral')).toBe(tex`\int []`)
  })

  test('from a gap to another one', () => {
    const text = tex`\frac{□}{□}`
    expect(gapFrom({ text, from: 0, to: 0 }, false)).toBe(6)
    expect(gapFrom({ text, from: 6, to: 7 }, false)).toBe(9)
    expect(gapFrom({ text, from: 9, to: 10 }, false)).toBeUndefined()
    expect(gapFrom({ text, from: 9, to: 10 }, true)).toBe(6)
    expect(gapFrom({ text, from: 0, to: 0 }, true)).toBeUndefined()
  })
})
