import type { Product } from '../hooks/use-catalog';

export function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  return (
    <article className="product-card">
      <div className="product-photo">
        <img src={product.image} alt={product.name} loading="lazy" />
        <span className="tag">{product.tag}</span>
        <button
          className="add-button"
          type="button"
          onClick={() => onAdd(product)}
          aria-label={`Agregar ${product.name}`}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      <div className="product-info">
        <div>
          <h3>{product.name}</h3>
          <p>{product.description}</p>
        </div>
        <b>S/ {product.price.toFixed(2)}</b>
      </div>
    </article>
  );
}
