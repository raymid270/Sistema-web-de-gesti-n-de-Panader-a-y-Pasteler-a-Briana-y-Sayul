import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCart } from './use-cart';
import type { Product } from '../../catalogo/hooks/use-catalog';

const pan: Product = {
  id: 'pan-campesino',
  name: 'Pan campesino',
  description: 'Corteza crujiente, miga suave',
  price: 8,
  image: '/pan.jpg',
  tag: 'EL CLÁSICO',
  category: 'Panes',
};

describe('[Component: Cart][Core][Fast] useCart', () => {
  it('agrega el producto con cantidad inicial uno', () => {
    const { result } = renderHook(() => useCart());

    act(() => result.current.add(pan));

    expect(result.current.lines).toEqual([{ product: pan, quantity: 1 }]);
    expect(result.current.count).toBe(1);
  });

  it('incrementa la línea existente y calcula el total como precio por cantidad', () => {
    const { result } = renderHook(() => useCart());

    act(() => {
      result.current.add(pan);
      result.current.add(pan);
    });

    expect(result.current.lines).toHaveLength(1);
    expect(result.current.lines[0].quantity).toBe(2);
    expect(result.current.total).toBe(16);
    expect(result.current.count).toBe(2);
  });
});
