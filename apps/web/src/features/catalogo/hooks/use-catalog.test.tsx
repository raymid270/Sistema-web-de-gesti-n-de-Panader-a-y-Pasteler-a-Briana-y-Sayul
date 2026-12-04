import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCatalog } from './use-catalog';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('[Component: Catalog][Minor][Slow] useCatalog', () => {
  it('no muestra productos de respaldo si la API responde con error', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));

    const { result } = renderHook(() => useCatalog());

    expect(result.current.products).toEqual([]);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('http://localhost:3000/api/v1/catalogo/productos'));
    await waitFor(() => expect(result.current.error).toBe('No pudimos cargar los datos de la tienda.'));
  });
});
