import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../../app/api-url';

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  tag: string;
  category: string;
};

export type CatalogCategory = { id: string; nombre: string; slug: string };

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const api = getApiBaseUrl();

    Promise.all([
      fetch(`${api}/api/v1/catalogo/productos`),
      fetch(`${api}/api/v1/catalogo/categorias`),
    ])
      .then(async ([productResponse, categoryResponse]) => {
        if (!productResponse.ok || !categoryResponse.ok) throw new Error('No pudimos cargar los datos de la tienda.');
        const [productRows, categoryRows] = await Promise.all([productResponse.json(), categoryResponse.json()]);
        setProducts(productRows);
        setCategories(categoryRows);
      })
      .catch(cause => setError(cause instanceof Error ? cause.message : 'No pudimos conectar con la base de datos.'))
      .finally(() => setLoading(false));
  }, []);

  return { products, categories, loading, error };
}
