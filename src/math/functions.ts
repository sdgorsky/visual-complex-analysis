import type { Complex, ComplexFunctionDef } from '../types'
import * as C from './complex'

export const FUNCTIONS: ComplexFunctionDef[] = [
  {
    id: 'z',
    label: 'z',
    latex: 'z',
    fn: (z: Complex): Complex => z,
  },
  {
    id: '1/(1+z2)',
    label: '1/(1+z\u00B2)',
    latex: '\\frac{1}{1+z^2}',
    fn: (z: Complex): Complex => C.div([1, 0], C.add([1, 0], C.pow(z, 2))),
  },
  {
    id: 'ez',
    label: 'e\u1DBB',
    latex: 'e^z',
    fn: (z: Complex): Complex => C.exp(z),
  },
  {
    id: 'sinz',
    label: 'sin(z)',
    latex: '\\sin(z)',
    fn: (z: Complex): Complex => C.sin(z),
  },
  {
    id: 'cosz',
    label: 'cos(z)',
    latex: '\\cos(z)',
    fn: (z: Complex): Complex => C.cos(z),
  },
  {
    id: 'za',
    label: 'z\u1D43',
    latex: 'z^a',
    fn: (z: Complex): Complex => C.pow(z, 1),
    params: [{ key: 'a', label: 'a', min: -3, max: 3, default: 1, step: 0.05 }],
    createFn:
      (p) =>
      (z: Complex): Complex =>
        C.pow(z, p.a),
    createLabel: (p) => {
      const a = p.a
      if (Number.isInteger(a)) return `z^{${a}}`
      return `z^{${a.toFixed(1)}}`
    },
  },
]

export const DEFAULT_FUNCTION_ID = 'z2'
