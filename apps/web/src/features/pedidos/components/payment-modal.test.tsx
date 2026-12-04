import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PaymentModal } from './payment-modal';
import type { CartLine } from '../hooks/use-cart';

const lines: CartLine[] = [{
  product: {
    id: 'pan-campesino', name: 'Pan campesino', description: 'Miga suave', price: 8,
    image: '/pan.jpg', tag: 'EL CLÁSICO', category: 'Panes',
  },
  quantity: 2,
}];

describe('[Component: Payment][Core][Fast] PaymentModal', () => {
  it('muestra el total y prepara el detalle real del pedido para WhatsApp', () => {
    render(<PaymentModal lines={lines} total={16} onClose={vi.fn()} />);

    expect(screen.getByText('S/ 16.00')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Enviar pedido por WhatsApp/ });
    const url = new URL(link.getAttribute('href')!);

    expect(url.hostname).toBe('wa.me');
    expect(url.pathname).toBe('/51918304067');
    expect(url.searchParams.get('text')).toContain('Pan campesino x2');
    expect(url.searchParams.get('text')).toContain('Total: S/ 16.00');
  });
});
