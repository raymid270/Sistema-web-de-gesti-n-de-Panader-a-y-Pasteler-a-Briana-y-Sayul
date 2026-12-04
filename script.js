const API_ROOT = `http://${window.location.hostname || 'localhost'}:3000/api/v1`;

const menuButton = document.querySelector('.menu-toggle');
if (menuButton) {
  const menuStyle = document.createElement('style');
  menuStyle.textContent = '@media(max-width:600px){.desktop-nav.mobile-open{display:flex;position:absolute;z-index:8;top:70px;left:0;right:0;padding:20px 7%;background:#fffdf8;box-shadow:0 12px 20px #29251f12;flex-direction:column;gap:18px}.site-header{position:relative}}';
  document.head.append(menuStyle);
  menuButton.addEventListener('click', () => {
    const nav = document.querySelector('.desktop-nav');
    const open = nav.classList.toggle('mobile-open');
    menuButton.textContent = open ? '×' : '☰';
    menuButton.setAttribute('aria-expanded', String(open));
  });
}

function formatPhone(phone) {
  const local = String(phone || '').replace(/^51/, '');
  return local.length === 9 ? local.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : local;
}

function showCatalogMessage(message) {
  const catalog = document.querySelector('[data-catalog]');
  if (!catalog) return;
  catalog.replaceChildren();
  const status = document.createElement('p');
  status.className = 'catalog-message';
  status.textContent = message;
  catalog.append(status);
}

function renderCatalog(products) {
  const catalog = document.querySelector('[data-catalog]');
  if (!catalog) return;
  catalog.replaceChildren();
  if (!products.length) {
    showCatalogMessage('Pronto tendremos productos disponibles. Escríbenos por WhatsApp para consultar.');
    return;
  }
  products.forEach(product => {
    const card = document.createElement('article');
    card.className = 'product-card';
    const photo = document.createElement('div');
    photo.className = 'product-photo';
    const image = document.createElement('img');
    image.src = product.image || '';
    image.alt = product.name;
    image.loading = 'lazy';
    image.onerror = () => { image.onerror = null; image.src = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80'; };
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = product.tag || product.category;
    const add = document.createElement('button');
    add.className = 'add-button';
    add.type = 'button';
    add.textContent = '+';
    add.setAttribute('aria-label', `Pedir ${product.name}`);
    add.addEventListener('click', () => { window.location.href = `app.html?producto=${encodeURIComponent(product.id)}`; });
    photo.append(image, tag, add);
    const info = document.createElement('div');
    info.className = 'product-info';
    const description = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = product.name;
    const detail = document.createElement('p');
    detail.textContent = product.description || '';
    description.append(title, detail);
    const price = document.createElement('b');
    price.textContent = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(product.price));
    info.append(description, price);
    card.append(photo, info);
    catalog.append(card);
  });
}

function updateBusiness(settings) {
  const phone = String(settings.telefonoWhatsapp || '51918304067').replace(/\D/g, '');
  const formattedPhone = formatPhone(phone);
  document.querySelectorAll('a[href*="wa.me/"], [data-whatsapp]').forEach(link => { link.href = `https://wa.me/${phone}`; });
  document.querySelectorAll('[data-whatsapp-number], [data-yape]').forEach(element => { element.textContent = formattedPhone; });
  const address = document.querySelector('[data-address]');
  const hours = document.querySelector('[data-hours]');
  if (address) address.textContent = settings.direccion || '';
  if (hours) hours.textContent = settings.horario || '';
  document.querySelectorAll('.brand > span:last-child').forEach(brand => {
    brand.textContent = settings.nombreComercial || 'Panadería y Pastelería Briana y Sayul';
  });
}

Promise.all([
  fetch(`${API_ROOT}/catalogo/productos`).then(response => { if (!response.ok) throw new Error('catalog'); return response.json(); }),
  fetch(`${API_ROOT}/configuracion/negocio`).then(response => { if (!response.ok) throw new Error('settings'); return response.json(); }),
]).then(([products, settings]) => {
  renderCatalog(Array.isArray(products) ? products : products.value || []);
  updateBusiness(settings);
}).catch(error => {
  console.error('No se pudo cargar el portal desde la API.', error);
  showCatalogMessage('No pudimos conectar con el catálogo. Verifica que la API y MySQL estén activos.');
});
