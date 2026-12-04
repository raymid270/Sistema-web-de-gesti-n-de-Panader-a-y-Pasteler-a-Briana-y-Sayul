const API_ROOT = `http://${window.location.hostname || 'localhost'}:3000/api/v1`;
const CART_KEY = 'briana-sayul-cart-v1';
const state = { products: [], categories: [], business: {}, category: 'all', search: '', cart: readCart() };
const productsElement = document.querySelector('.app-products');
const categoryElement = document.querySelector('.category-row');
const searchElement = document.querySelector('#product-search');
const overlay = document.querySelector('.payment-overlay');

function readCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    return cart && typeof cart === 'object' ? cart : {};
  } catch { return {}; }
}

function formatPrice(value) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value));
}

function showError(message) {
  const error = document.querySelector('.order-error');
  error.textContent = message;
  error.hidden = !message;
}

function imageFallback(image) {
  image.onerror = () => {
    image.onerror = null;
    image.src = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80';
  };
}

function renderCategories() {
  categoryElement.replaceChildren();
  [{ slug: 'all', nombre: 'Todo' }, ...state.categories.filter(category =>
    state.products.some(product => product.category === category.nombre)
  )].forEach(category => {
    const button = document.createElement('button');
    button.className = `category${state.category === category.slug ? ' active' : ''}`;
    button.dataset.category = category.slug;
    button.textContent = category.nombre;
    categoryElement.append(button);
  });
}

function renderProducts() {
  const query = state.search.trim().toLocaleLowerCase('es');
  const selectedCategory = state.categories.find(category => category.slug === state.category);
  const products = state.products.filter(product =>
    (!selectedCategory || product.category === selectedCategory.nombre) &&
    (!query || `${product.name} ${product.description}`.toLocaleLowerCase('es').includes(query))
  );
  productsElement.replaceChildren();
  if (!products.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-products';
    empty.textContent = state.products.length
      ? 'No encontramos productos con ese filtro. Prueba otra categoría o búsqueda.'
      : 'No hay productos publicados. Agrégalos desde el panel administrativo.';
    productsElement.append(empty);
    return;
  }
  products.forEach(product => {
    const card = document.createElement('article');
    card.className = 'app-product';
    const picture = document.createElement('div');
    picture.className = 'app-product-image';
    const image = document.createElement('img');
    image.src = product.image || '';
    image.alt = product.name;
    image.loading = 'lazy';
    imageFallback(image);
    picture.append(image);
    if (product.tag) {
      const tag = document.createElement('span');
      tag.textContent = product.tag;
      picture.append(tag);
    }
    const copy = document.createElement('div');
    copy.className = 'app-product-copy';
    const details = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = product.name;
    const description = document.createElement('p');
    description.textContent = product.description;
    details.append(title, description);
    const price = document.createElement('div');
    price.className = 'app-price';
    price.append(document.createTextNode(formatPrice(product.price)));
    const add = document.createElement('button');
    add.className = 'app-add';
    add.type = 'button';
    add.textContent = '+';
    add.setAttribute('aria-label', `Añadir ${product.name}`);
    add.addEventListener('click', () => addToCart(product));
    price.append(add);
    copy.append(details, price);
    card.append(picture, copy);
    productsElement.append(card);
  });
}

function cartLines() {
  return Object.values(state.cart).filter(item => item.quantity > 0);
}

function cartTotal() {
  return cartLines().reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function addToCart(product) {
  const item = state.cart[product.id] || { id: product.id, name: product.name, price: product.price, image: product.image, quantity: 0 };
  item.name = product.name;
  item.price = product.price;
  item.image = product.image;
  item.quantity += 1;
  state.cart[product.id] = item;
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  renderCart();
}

function renderCart() {
  const lines = cartLines();
  const count = lines.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector('.cart-count').textContent = `${count} ${count === 1 ? 'producto' : 'productos'}`;
  document.querySelector('.cart-icon i').textContent = String(count);
  document.querySelector('.cart-total').textContent = formatPrice(cartTotal());
  document.querySelector('.checkout').disabled = count === 0;
}

function renderPaymentLines() {
  const container = document.querySelector('.payment-lines');
  container.replaceChildren();
  cartLines().forEach(item => {
    const row = document.createElement('div');
    row.className = 'payment-line';
    const image = document.createElement('img');
    image.src = item.image;
    image.alt = '';
    imageFallback(image);
    const label = document.createElement('span');
    label.textContent = `${item.name} × ${item.quantity}`;
    const price = document.createElement('b');
    price.textContent = formatPrice(item.price * item.quantity);
    row.append(image, label, price);
    container.append(row);
  });
}

function closePayment() {
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
}

function whatsappUrl(message) {
  return `https://wa.me/${state.business.telefonoWhatsapp}?text=${encodeURIComponent(message)}`;
}

function syncBusinessSettings() {
  const whatsapp = String(state.business.telefonoWhatsapp || '51918304067').replace(/\D/g, '');
  const local = whatsapp.replace(/^51/, '');
  const phone = local.length === 9 ? local.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : local;
  document.querySelector('.yape-number').textContent = phone;
  document.querySelectorAll('.brand > span:last-child').forEach(brand => {
    brand.textContent = state.business.nombreComercial || 'Panadería y Pastelería Briana y Sayul';
  });
}

categoryElement.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  renderCategories();
  renderProducts();
});
searchElement.addEventListener('input', () => { state.search = searchElement.value; renderProducts(); });
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchElement.focus();
  }
  if (event.key === 'Escape') closePayment();
});
document.querySelector('.focus-search').addEventListener('click', event => { event.preventDefault(); searchElement.focus(); });
document.querySelector('.checkout').addEventListener('click', () => {
  renderPaymentLines();
  showError('');
  document.querySelector('.modal-total').textContent = formatPrice(cartTotal());
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.querySelector('#customer-name').focus();
});
document.querySelector('.payment-close').addEventListener('click', closePayment);
overlay.addEventListener('click', event => { if (event.target === overlay) closePayment(); });
document.querySelector('.whatsapp-order').addEventListener('click', async event => {
  const name = document.querySelector('#customer-name');
  const phone = document.querySelector('#customer-phone');
  if (!name.reportValidity() || !phone.reportValidity()) return;
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = 'Guardando pedido…';
  showError('');
  try {
    const response = await fetch(`${API_ROOT}/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: name.value.trim(),
        telefono: phone.value.replace(/[\s-]/g, ''),
        lineas: cartLines().map(item => ({ productoId: item.id, cantidad: item.quantity })),
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(Array.isArray(result.message) ? result.message.join(' ') : result.message || 'No pudimos guardar el pedido.');
    const lines = cartLines().map(item => `• ${item.name} x${item.quantity}`).join('\n');
    const message = `Hola, registré el pedido ${result.codigo}:\n${lines}\nTotal confirmado: ${formatPrice(result.total)}\nPagaré por Yape al ${document.querySelector('.yape-number').textContent}. ¿Me confirman la entrega?`;
    state.cart = {};
    localStorage.removeItem(CART_KEY);
    renderCart();
    window.location.assign(whatsappUrl(message));
  } catch (error) {
    showError(error instanceof Error ? error.message : 'No pudimos guardar el pedido. Intenta de nuevo.');
  } finally {
    button.disabled = false;
    button.innerHTML = 'Enviar pedido por WhatsApp <span>↗</span>';
  }
});

async function loadPortalData() {
  const [productsResponse, categoriesResponse, businessResponse] = await Promise.all([
    fetch(`${API_ROOT}/catalogo/productos`),
    fetch(`${API_ROOT}/catalogo/categorias`),
    fetch(`${API_ROOT}/configuracion/negocio`),
  ]);
  if (![productsResponse, categoriesResponse, businessResponse].every(response => response.ok)) {
    throw new Error('No pudimos conectar con el catálogo y la configuración de la tienda.');
  }
  const [products, categories, business] = await Promise.all([
    productsResponse.json(), categoriesResponse.json(), businessResponse.json(),
  ]);
  state.products = products;
  state.categories = categories;
  state.business = business;
  const currentProducts = new Map(products.map(product => [product.id, product]));
  const currentCart = {};
  Object.values(state.cart).forEach(item => {
    const product = currentProducts.get(item.id);
    if (product) currentCart[product.id] = { ...item, name: product.name, price: product.price, image: product.image };
  });
  state.cart = currentCart;
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  syncBusinessSettings();
  renderCategories();
  renderProducts();
  renderCart();
  const initialProduct = new URLSearchParams(window.location.search).get('producto');
  const product = products.find(item => item.id === initialProduct);
  if (product) addToCart(product);
}

renderCart();
loadPortalData().catch(error => {
  console.error('No se pudo cargar el portal desde la base de datos.', error);
  productsElement.innerHTML = '<p class="empty-products">No pudimos conectar con el catálogo. Verifica que MySQL y la API estén activos.</p>';
});
