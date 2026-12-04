import { useState } from 'react';
import { CategoryFilter } from '../components/category-filter';
import { ProductCard } from '../components/product-card';
import { useCatalog } from '../hooks/use-catalog';
import { useCart } from '../../pedidos/hooks/use-cart';
import { CartDrawer } from '../../pedidos/components/cart-drawer';
import { useBusinessSettings } from '../hooks/use-business-settings';

export function CatalogView() {
  const { products, categories, loading, error } = useCatalog();
  const business = useBusinessSettings();
  const cart = useCart();
  const [category, setCategory] = useState('Todo');
  const visible = category === 'Todo'
    ? products
    : products.filter(product => product.category === category);

  return (
    <>
      <main>
        <section className="hero" id="inicio" aria-labelledby="hero-title">
          <div className="hero-copy">
            <small className="eyebrow">HECHO CON CARIÑO, CADA MAÑANA</small>
            <h1 id="hero-title">El sabor de<br /><em>volver a casa.</em></h1>
            <p>Pan artesanal, pasteles para compartir y ese aroma que reúne a todos alrededor de la mesa.</p>
            <a className="button-red" href="#productos">Descubre nuestros productos <span aria-hidden="true">→</span></a>
            <div className="proof"><span aria-hidden="true">✳</span> Hecho a mano con ingredientes de aquí</div>
          </div>
          <div className="hero-image">
            <img src="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1300&q=85" alt="Pan artesanal recién horneado" />
            <div className="image-note"><span aria-hidden="true">✦</span> <b>Recién salido del horno</b></div>
          </div>
        </section>

        <div className="marquee" aria-label="Masa madre, pasteles para compartir, ingredientes locales y sabor de casa">
          <span>Masa madre</span><span aria-hidden="true">✳</span><span>Pasteles para compartir</span><span aria-hidden="true">✳</span><span>Ingredientes locales</span><span aria-hidden="true">✳</span><span>El sabor de casa</span>
        </div>

        <section className="intro" id="historia" aria-labelledby="story-title">
          <small className="eyebrow">UNA HISTORIA QUE SE COMPARTE</small>
          <div>
            <h2 id="story-title">Lo bueno se hace<br /><em>sin apuro.</em></h2>
            <p>Desde temprano, nuestras manos preparan cada masa con paciencia, ingredientes frescos y recetas que pasan de generación en generación.</p>
          </div>
        </section>

        <section className="products" id="productos" aria-labelledby="products-title">
          <small className="eyebrow">RECIÉN HECHO PARA TI</small>
          <h2 id="products-title">Favoritos de <em>la casa</em></h2>
          <CategoryFilter value={category} categories={categories} onChange={setCategory} />
          {loading ? (
            <p className="empty-products" role="status">Cargando productos…</p>
          ) : error ? (
            <p className="empty-products" role="alert">{error}</p>
          ) : visible.length > 0 ? (
            <div className="product-grid">{visible.map(product => <ProductCard key={product.id} product={product} onAdd={cart.add} />)}</div>
          ) : (
            <p className="empty-products" role="status">Pronto tendremos nuevos productos en esta categoría. Mientras tanto, descubre nuestros favoritos.</p>
          )}
        </section>

        <section className="visit" id="locales" aria-labelledby="visit-title">
          <div>
            <small className="eyebrow">PAGO POR BILLETERA DIGITAL</small>
            <h2 id="visit-title">Yape al<br /><em>{business.telefonoWhatsapp.replace(/^51/, '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}</em></h2>
            <p>Envía el comprobante por WhatsApp para confirmar tu pedido.</p>
          </div>
          <div className="visit-details">
            <p><span aria-hidden="true">⌖</span> {business.direccion}</p>
            <p><span aria-hidden="true">◷</span> {business.horario}</p>
            <p>WhatsApp: <b>{business.telefonoWhatsapp.replace(/^51/, '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}</b></p>
            <a href={`https://wa.me/${business.telefonoWhatsapp}`} target="_blank" rel="noreferrer">Escríbenos por WhatsApp <span aria-hidden="true">↗</span></a>
          </div>
        </section>
      </main>
      {business.telefonoWhatsapp && <CartDrawer lines={cart.lines} total={cart.total} count={cart.count} whatsapp={business.telefonoWhatsapp} />}
    </>
  );
}
