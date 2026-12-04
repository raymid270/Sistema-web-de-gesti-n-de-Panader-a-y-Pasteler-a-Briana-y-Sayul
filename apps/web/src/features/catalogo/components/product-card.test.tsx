import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProductCard } from './product-card';
import type { Product } from '../hooks/use-catalog';

const product: Product = {
  id: 'croissant',
  name: 'Croissant de mantequilla',
  description: 'Hojaldre hecho con paciencia',
  price: 6.5,
  image: '/croissant.jpg',
  tag: 'FAVORITO',
  category: 'Dulces',
};

describe('[Component: Catalog][Core][Fast] ProductCard', () => {
  it('muestra nombre, descripción y precio formateado en soles', () => {
    render(<ProductCard product={product} onAdd={vi.fn()} />);

    expect(screen.getByRole('heading', { name: product.name })).toBeInTheDocument();
    expect(screen.getByText(product.description)).toBeInTheDocument();
    expect(screen.getByText('S/ 6.50')).toBeInTheDocument();
  });

  it('envía el producto correcto al callback al pulsar agregar', () => {
    const onAdd = vi.fn();
    render(<ProductCard product={product} onAdd={onAdd} />);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar Croissant de mantequilla' }));

    expect(onAdd).toHaveBeenCalledExactlyOnceWith(product);
  });
});
