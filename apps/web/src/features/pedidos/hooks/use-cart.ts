import { useMemo, useState } from 'react';
import type { Product } from '../../catalogo/hooks/use-catalog';
export type CartLine = { product: Product; quantity: number };
export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);
  const add = (product: Product) => setLines(current => { const found = current.find(line => line.product.id === product.id); return found ? current.map(line => line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line) : [...current, { product, quantity: 1 }]; });
  const total = useMemo(() => lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0), [lines]);
  return { lines, add, total, count: lines.reduce((sum, line) => sum + line.quantity, 0) };
}
