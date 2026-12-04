import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../app/api-url';
import './admin.css';

const apiRoot = `${getApiBaseUrl()}/api/v1`;

type AdminUser = { id: string; nombre: string; email: string; rol: string };
type Category = { id: string; nombre: string; descripcion?: string | null; activa: boolean; orden: number; _count?: { productos: number } };
type Product = {
  id: string; nombre: string; descripcion: string | null; precio: number; imagenUrl: string | null;
  sku: string | null; stock: number; destacado: boolean; activo: boolean; orden: number;
  categoriaId: string; categoria: { id: string; nombre: string };
};
type Order = {
  id: string; codigo: string; estado: string; total: string | number; createdAt: string;
  cliente: { nombre: string; telefono: string } | null;
  pago: { estado: string; metodo: string } | null;
  lineas: { cantidad: number; producto: { nombre: string } }[];
};
type Dashboard = {
  resumen: { productos: number; categorias: number; pedidos: number; clientes: number; ventas: number };
  pedidosRecientes: Order[];
  pocoStock: Product[];
};
type Settings = { nombreComercial: string; telefonoWhatsapp: string; direccion: string; horario: string };
type Section = 'overview' | 'products' | 'categories' | 'orders' | 'settings';
type ProductForm = {
  nombre: string; descripcion: string; precio: string; imagenUrl: string; sku: string;
  stock: string; destacado: boolean; activo: boolean; orden: string; categoriaId: string;
};

const emptyProduct: ProductForm = {
  nombre: '', descripcion: '', precio: '', imagenUrl: '', sku: '', stock: '0',
  destacado: false, activo: true, orden: '0', categoriaId: '',
};

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${apiRoot}${path}`, {
    ...init,
    credentials: 'include',
    headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(' ') : body?.message;
    throw new Error(message ?? 'No pudimos completar la solicitud.');
  }
  return body as T;
}

function money(value: number | string) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value));
}

function date(value: string) {
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

const sectionLabels: Record<Section, string> = {
  overview: 'Resumen', products: 'Productos', categories: 'Categorías', orders: 'Pedidos', settings: 'Tienda',
};

export function AdminView() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [section, setSection] = useState<Section>('overview');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<Settings>({ nombreComercial: '', telefonoWhatsapp: '', direccion: '', horario: '' });
  const [search, setSearch] = useState('');
  const [searchVersion, setSearchVersion] = useState(0);
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProduct);
  const [categoryModal, setCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({ nombre: '', descripcion: '', activa: true, orden: '0' });

  useEffect(() => {
    api<{ user: AdminUser }>('/admin/auth/me')
      .then(result => setUser(result.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    setError('');
    setBusy(true);
    const load = async () => {
      try {
        if (section === 'overview') {
          setDashboard(await api<Dashboard>('/admin/dashboard'));
        } else if (section === 'products') {
          const query = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
          const [productRows, categoryRows] = await Promise.all([
            api<Product[]>(`/admin/productos${query}`), api<Category[]>('/admin/categorias'),
          ]);
          setProducts(productRows);
          setCategories(categoryRows);
        } else if (section === 'categories') {
          setCategories(await api<Category[]>('/admin/categorias'));
        } else if (section === 'orders') {
          setOrders(await api<Order[]>('/admin/pedidos'));
        } else {
          setSettings(await api<Settings>('/admin/configuracion'));
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'No pudimos cargar esta sección.');
      } finally {
        setBusy(false);
      }
    };
    void load();
  }, [user, section, searchVersion]);

  async function signOut() {
    await api('/admin/auth/logout', { method: 'POST' }).catch(() => undefined);
    setUser(null);
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      ...productForm,
      precio: Number(productForm.precio),
      stock: Number(productForm.stock),
      orden: Number(productForm.orden),
      descripcion: productForm.descripcion || null,
      imagenUrl: productForm.imagenUrl || null,
      sku: productForm.sku || null,
    };
    try {
      if (editingProduct) {
        await api(`/admin/productos/${editingProduct.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        setNotice('Producto actualizado.');
      } else {
        await api('/admin/productos', { method: 'POST', body: JSON.stringify(payload) });
        setNotice('Producto agregado al catálogo.');
      }
      setProductModal(false);
      const query = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      setProducts(await api<Product[]>(`/admin/productos${query}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar el producto.');
    } finally {
      setBusy(false);
    }
  }

  function openProduct(product?: Product) {
    setEditingProduct(product ?? null);
    setProductForm(product ? {
      nombre: product.nombre,
      descripcion: product.descripcion ?? '',
      precio: String(product.precio),
      imagenUrl: product.imagenUrl ?? '',
      sku: product.sku ?? '',
      stock: String(product.stock),
      destacado: product.destacado,
      activo: product.activo,
      orden: String(product.orden),
      categoriaId: product.categoriaId,
    } : { ...emptyProduct, categoriaId: categories.find(category => category.activa)?.id ?? '' });
    setProductModal(true);
  }

  async function archiveProduct(product: Product) {
    if (!window.confirm(`¿Archivar “${product.nombre}”? Dejará de aparecer en la tienda, pero se conservará el historial de pedidos.`)) return;
    try {
      await api(`/admin/productos/${product.id}`, { method: 'DELETE' });
      setProducts(current => current.filter(item => item.id !== product.id));
      setNotice('Producto archivado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo archivar el producto.');
    }
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = { ...categoryForm, orden: Number(categoryForm.orden), descripcion: categoryForm.descripcion || null };
      const path = editingCategory ? `/admin/categorias/${editingCategory.id}` : '/admin/categorias';
      await api(path, { method: editingCategory ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setCategoryModal(false);
      setCategories(await api<Category[]>('/admin/categorias'));
      setNotice(editingCategory ? 'Categoría actualizada.' : 'Categoría creada.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la categoría.');
    } finally {
      setBusy(false);
    }
  }

  async function archiveCategory(category: Category) {
    if (!window.confirm(`¿Archivar la categoría “${category.nombre}”?`)) return;
    try {
      await api(`/admin/categorias/${category.id}`, { method: 'DELETE' });
      setCategories(await api<Category[]>('/admin/categorias'));
      setNotice('Categoría archivada.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo archivar la categoría.');
    }
  }

  async function setOrderStatus(orderId: string, estado: string) {
    try {
      await api(`/admin/pedidos/${orderId}/estado`, { method: 'PUT', body: JSON.stringify({ estado }) });
      setOrders(await api<Order[]>('/admin/pedidos'));
      setNotice('Estado del pedido actualizado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo actualizar el pedido.');
    }
  }

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      setSettings(await api<Settings>('/admin/configuracion', { method: 'PUT', body: JSON.stringify(settings) }));
      setNotice('Datos de la tienda guardados.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la configuración.');
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) return <div className="admin-loading"><span className="admin-spinner" />Comprobando acceso seguro…</div>;
  if (!user) return <LoginForm onLogin={setUser} />;

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <a href="/" className="admin-brand"><span className="brand-mark">BS</span><span>PanGest <small>ADMINISTRACIÓN</small></span></a>
        <div className="admin-nav-label">GESTIÓN DE TIENDA</div>
        <nav className="admin-nav" aria-label="Panel administrativo">
          {(Object.keys(sectionLabels) as Section[]).map(key => (
            <button key={key} className={section === key ? 'selected' : ''} onClick={() => { setSection(key); setNotice(''); }}>
              <span className="admin-nav-icon" aria-hidden="true">{({ overview: '◫', products: '▧', categories: '▤', orders: '▣', settings: '⚙' } as const)[key]}</span>
              {sectionLabels[key]}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <a href="/" className="back-store">← Volver a la tienda</a>
          <div className="admin-user"><span className="avatar">{user.nombre.slice(0, 1).toUpperCase()}</span><span><b>{user.nombre}</b><small>{user.rol === 'ADMIN' ? 'Administrador' : 'Editor'}</small></span><button onClick={signOut} aria-label="Cerrar sesión" title="Cerrar sesión">↪</button></div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div><small>BRIANA Y SAYUL / ADMINISTRACIÓN</small><h1>{sectionLabels[section]}</h1></div>
          <div className="admin-top-actions"><span className="store-status"><i /> Tienda activa</span><a href="/" target="_blank" rel="noreferrer">Ver tienda ↗</a></div>
        </header>
        <div className="admin-content">
          {error && <div className="admin-alert" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Cerrar aviso">×</button></div>}
          {notice && <div className="admin-notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Cerrar aviso">×</button></div>}
          {busy && <div className="section-loading"><span className="admin-spinner" />Cargando…</div>}
          {!busy && section === 'overview' && dashboard && <DashboardView data={dashboard} onOrders={() => setSection('orders')} />}
          {!busy && section === 'products' && <ProductsView products={products} search={search} setSearch={setSearch} onSearch={() => setSearchVersion(value => value + 1)} onAdd={() => openProduct()} onEdit={openProduct} onArchive={archiveProduct} />}
          {!busy && section === 'categories' && <CategoriesView categories={categories} onAdd={() => { setEditingCategory(null); setCategoryForm({ nombre: '', descripcion: '', activa: true, orden: String(categories.length + 1) }); setCategoryModal(true); }} onEdit={category => { setEditingCategory(category); setCategoryForm({ nombre: category.nombre, descripcion: category.descripcion ?? '', activa: category.activa, orden: String(category.orden) }); setCategoryModal(true); }} onArchive={archiveCategory} />}
          {!busy && section === 'orders' && <OrdersView orders={orders} onStatus={setOrderStatus} />}
          {!busy && section === 'settings' && <SettingsView settings={settings} setSettings={setSettings} onSave={saveSettings} saving={busy} />}
        </div>
      </main>

      {productModal && <ProductEditor product={editingProduct} categories={categories.filter(category => category.activa)} value={productForm} setValue={setProductForm} saving={busy} onClose={() => setProductModal(false)} onSubmit={saveProduct} />}
      {categoryModal && <CategoryEditor category={editingCategory} value={categoryForm} setValue={setCategoryForm} saving={busy} onClose={() => setCategoryModal(false)} onSubmit={saveCategory} />}
    </div>
  );
}

function LoginForm({ onLogin }: { onLogin: (user: AdminUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api<{ user: AdminUser }>('/admin/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      onLogin(result.user);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No pudimos iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-art"><div className="login-art-top"><a href="/" className="admin-brand"><span className="brand-mark">BS</span><span>Briana y Sayul</span></a><span className="login-art-caption">PANADERÍA ARTESANAL · AREQUIPA</span></div><div className="login-art-copy"><span className="eyebrow">EL SABOR DE VOLVER A CASA</span><h1>Todo lo bueno<br />empieza <em>desde aquí.</em></h1><p>Administra tu catálogo, organiza tus pedidos y mantén tu tienda al día.</p></div><span className="login-art-foot">Hecho con cariño, cada mañana.</span></div>
      <section className="login-panel"><div className="login-form-wrap"><span className="login-icon">BS</span><small className="eyebrow">PANEL DE ADMINISTRACIÓN</small><h2>Qué bueno verte.</h2><p>Ingresa tus datos para administrar la tienda.</p>
        <form onSubmit={submit}>
          <label>Correo electrónico<input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required placeholder="tu@negocio.com" /></label>
          <label>Contraseña<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required minLength={10} placeholder="Tu contraseña segura" /></label>
          {error && <div className="admin-alert" role="alert">{error}</div>}
          <button className="admin-primary login-submit" disabled={busy}>{busy ? 'Verificando…' : 'Entrar al panel'} <span aria-hidden="true">→</span></button>
        </form>
        <a className="login-back" href="/">← Volver a la tienda</a>
      </div></section>
    </main>
  );
}

function DashboardView({ data, onOrders }: { data: Dashboard; onOrders: () => void }) {
  const metrics = [
    { label: 'Ventas confirmadas', value: money(data.resumen.ventas), icon: '↗', note: 'Pedidos pagados y completados' },
    { label: 'Productos activos', value: data.resumen.productos, icon: '▧', note: `${data.resumen.categorias} categorías` },
    { label: 'Pedidos recibidos', value: data.resumen.pedidos, icon: '▣', note: 'En todos los estados' },
    { label: 'Clientes', value: data.resumen.clientes, icon: '♙', note: 'Registros de clientes' },
  ];
  return (
    <>
      <div className="welcome-row"><div><h2>Buenos días ☀</h2><p>Este es el resumen de tu panadería.</p></div><span className="today-date">{new Intl.DateTimeFormat('es-PE', { dateStyle: 'full' }).format(new Date())}</span></div>
      <div className="metric-grid">{metrics.map(metric => <article className="metric-card" key={metric.label}><div className="metric-top"><span>{metric.label}</span><i>{metric.icon}</i></div><strong>{metric.value}</strong><small>{metric.note}</small></article>)}</div>
      <div className="dashboard-grid">
        <section className="admin-card"><div className="card-heading"><div><h3>Pedidos recientes</h3><p>Actividad más nueva de la tienda</p></div><button className="text-action" onClick={onOrders}>Ver todos →</button></div>
          {data.pedidosRecientes.length ? <div className="table-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Total</th></tr></thead><tbody>{data.pedidosRecientes.map(order => <tr key={order.id}><td><b>#{order.codigo.slice(0, 8).toUpperCase()}</b><small>{date(order.createdAt)}</small></td><td>{order.cliente?.nombre ?? 'Cliente de tienda'}</td><td><StatusBadge status={order.estado} /></td><td>{money(order.total)}</td></tr>)}</tbody></table></div> : <EmptyState title="Aún no hay pedidos" detail="Cuando llegue un pedido aparecerá aquí." />}
        </section>
        <section className="admin-card stock-card"><div className="card-heading"><div><h3>Revisar inventario</h3><p>Productos con cinco unidades o menos</p></div><span className="stock-count">{data.pocoStock.length}</span></div>
          {data.pocoStock.length ? <div className="stock-list">{data.pocoStock.map(product => <div className="stock-row" key={product.id}><div className="stock-thumb">{product.imagenUrl ? <img src={product.imagenUrl} alt="" /> : <span>🍞</span>}</div><span><b>{product.nombre}</b><small>{product.categoria.nombre}</small></span><strong className={product.stock === 0 ? 'out-stock' : ''}>{product.stock} <small>uds.</small></strong></div>)}</div> : <EmptyState title="Inventario saludable" detail="No hay productos con stock bajo." />}
        </section>
      </div>
    </>
  );
}

function ProductsView({ products, search, setSearch, onSearch, onAdd, onEdit, onArchive }: {
  products: Product[]; search: string; setSearch: (value: string) => void; onSearch: () => void;
  onAdd: () => void; onEdit: (product: Product) => void; onArchive: (product: Product) => void;
}) {
  return (
    <section className="admin-card listing-card">
      <div className="card-heading listing-heading"><div><h3>Catálogo de productos</h3><p>Administra lo que aparece en tu tienda.</p></div><button className="admin-primary" onClick={onAdd}><span>＋</span> Agregar producto</button></div>
      <form className="table-tools" onSubmit={event => { event.preventDefault(); onSearch(); }}><label className="search-box"><span aria-hidden="true">⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar por nombre o SKU…" /></label><span className="table-count">{products.length} productos</span></form>
      {products.length ? <div className="table-wrap"><table className="products-table"><thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{products.map(product => <tr key={product.id}>
        <td><div className="product-cell"><div className="product-thumb">{product.imagenUrl ? <img src={product.imagenUrl} alt="" /> : <span>🍞</span>}</div><span><b>{product.nombre}</b><small>{product.sku || 'Sin SKU'}{product.destacado ? ' · Favorito' : ''}</small></span></div></td>
        <td>{product.categoria.nombre}</td><td><b>{money(product.precio)}</b></td><td><span className={product.stock <= 5 ? 'stock-warning' : ''}>{product.stock} uds.</span></td><td><StatusBadge status={product.activo ? 'ACTIVO' : 'INACTIVO'} /></td>
        <td><div className="row-actions"><button onClick={() => onEdit(product)} aria-label={`Editar ${product.nombre}`} title="Editar">✎</button>{product.activo && <button onClick={() => onArchive(product)} aria-label={`Archivar ${product.nombre}`} title="Archivar">⋯</button>}</div></td>
      </tr>)}</tbody></table></div> : <EmptyState title="Todavía no hay productos" detail="Agrega tu primer producto para empezar a completar el catálogo." />}
    </section>
  );
}

function CategoriesView({ categories, onAdd, onEdit, onArchive }: { categories: Category[]; onAdd: () => void; onEdit: (category: Category) => void; onArchive: (category: Category) => void }) {
  return (
    <section className="admin-card listing-card"><div className="card-heading listing-heading"><div><h3>Categorías del catálogo</h3><p>Organiza los productos para que tus clientes encuentren lo que buscan.</p></div><button className="admin-primary" onClick={onAdd}><span>＋</span> Nueva categoría</button></div>
      {categories.length ? <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Descripción</th><th>Productos</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{categories.map(category => <tr key={category.id}><td><b>{category.nombre}</b></td><td>{category.descripcion || '—'}</td><td>{category._count?.productos ?? 0}</td><td><StatusBadge status={category.activa ? 'ACTIVA' : 'INACTIVA'} /></td><td><div className="row-actions"><button onClick={() => onEdit(category)} aria-label={`Editar ${category.nombre}`}>✎</button>{category.activa && <button onClick={() => onArchive(category)} aria-label={`Archivar ${category.nombre}`}>⋯</button>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="Crea tu primera categoría" detail="Las categorías ayudan a organizar el catálogo de la tienda." />}
    </section>
  );
}

const nextOrderStates: Record<string, string[]> = {
  BORRADOR: ['PENDIENTE_PAGO', 'CANCELADO'],
  PENDIENTE_PAGO: ['PAGADO', 'CANCELADO'],
  PAGADO: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO', 'CANCELADO'],
  LISTO: ['ENTREGADO', 'CANCELADO'],
  ENTREGADO: [],
  CANCELADO: [],
};
function OrdersView({ orders, onStatus }: { orders: Order[]; onStatus: (id: string, status: string) => void }) {
  return <section className="admin-card listing-card"><div className="card-heading"><div><h3>Pedidos de la tienda</h3><p>Consulta pedidos y actualiza su estado.</p></div><span className="table-count">{orders.length} pedidos</span></div>
    {orders.length ? <div className="table-wrap"><table className="orders-table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Detalle</th><th>Pago</th><th>Total</th><th>Estado</th></tr></thead><tbody>{orders.map(order => {
      const states = [order.estado, ...(nextOrderStates[order.estado] ?? [])];
      return <tr key={order.id}><td><b>#{order.codigo.slice(0, 8).toUpperCase()}</b><small>{date(order.createdAt)}</small></td><td>{order.cliente?.nombre ?? 'Pedido por WhatsApp'}<small>{order.cliente?.telefono ?? '—'}</small></td><td>{order.lineas.map(line => `${line.cantidad} × ${line.producto.nombre}`).join(', ') || '—'}</td><td>{order.pago?.metodo ?? '—'}<small>{order.pago?.estado ?? 'Sin pago'}</small></td><td><b>{money(order.total)}</b></td><td><select aria-label={`Estado del pedido ${order.codigo}`} value={order.estado} onChange={event => { if (event.target.value !== order.estado) onStatus(order.id, event.target.value); }}>{states.map(state => <option key={state} value={state}>{state.replaceAll('_', ' ')}</option>)}</select></td></tr>;
    })}</tbody></table></div> : <EmptyState title="No hay pedidos por mostrar" detail="Los nuevos pedidos aparecerán en esta lista." />}
  </section>;
}

function SettingsView({ settings, setSettings, onSave, saving }: { settings: Settings; setSettings: (value: Settings) => void; onSave: (event: React.FormEvent<HTMLFormElement>) => void; saving: boolean }) {
  return <section className="admin-card settings-card"><div className="card-heading"><div><h3>Información de la tienda</h3><p>Estos datos aparecen en el catálogo y ayudan a tus clientes a contactarte.</p></div></div><form className="admin-form settings-form" onSubmit={onSave}>
    <label>Nombre comercial<input required maxLength={160} value={settings.nombreComercial} onChange={event => setSettings({ ...settings, nombreComercial: event.target.value })} /></label>
    <label>WhatsApp de pedidos<input required maxLength={32} value={settings.telefonoWhatsapp} onChange={event => setSettings({ ...settings, telefonoWhatsapp: event.target.value })} placeholder="51918304067" /><small>Incluye 51 y los 9 dígitos, sin espacios ni signos.</small></label>
    <label>Dirección del local<input maxLength={200} value={settings.direccion} onChange={event => setSettings({ ...settings, direccion: event.target.value })} /></label>
    <label>Horario de atención<input maxLength={200} value={settings.horario} onChange={event => setSettings({ ...settings, horario: event.target.value })} /></label>
    <div className="form-actions"><button className="admin-primary" disabled={saving}>Guardar cambios</button></div>
  </form></section>;
}

function ProductEditor({ product, categories, value, setValue, saving, onClose, onSubmit }: {
  product: Product | null; categories: Category[]; value: ProductForm; setValue: (value: ProductForm) => void;
  saving: boolean; onClose: () => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const field = (key: keyof ProductForm, next: string | boolean) => setValue({ ...value, [key]: next });
  return <div className="editor-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className="editor-modal" role="dialog" aria-modal="true" aria-labelledby="product-editor-title">
    <div className="editor-heading"><div><small className="eyebrow">CATÁLOGO</small><h2 id="product-editor-title">{product ? 'Editar producto' : 'Agregar producto'}</h2><p>Completa la información que verán tus clientes.</p></div><button onClick={onClose} aria-label="Cerrar">×</button></div>
    <form className="admin-form" onSubmit={onSubmit}>
      <label className="wide-field">Nombre del producto<input required minLength={2} maxLength={180} value={value.nombre} onChange={event => field('nombre', event.target.value)} placeholder="Ej. Pan campesino" /></label>
      <label className="wide-field">Descripción<textarea rows={3} maxLength={10000} value={value.descripcion} onChange={event => field('descripcion', event.target.value)} placeholder="Describe sus ingredientes, sabor o tamaño…" /></label>
      <label>Precio (S/)<input required type="number" min="0.01" step="0.01" value={value.precio} onChange={event => field('precio', event.target.value)} placeholder="0.00" /></label>
      <label>Categoría<select required value={value.categoriaId} onChange={event => field('categoriaId', event.target.value)}><option value="">Selecciona una categoría</option>{categories.map(category => <option key={category.id} value={category.id}>{category.nombre}</option>)}</select></label>
      <label>Stock disponible<input required type="number" min="0" step="1" value={value.stock} onChange={event => field('stock', event.target.value)} /></label>
      <label>SKU <span className="optional-label">Opcional</span><input maxLength={80} value={value.sku} onChange={event => field('sku', event.target.value)} placeholder="PAN-001" /></label>
      <label className="wide-field">URL de la imagen <span className="optional-label">Opcional</span><input type="url" maxLength={2048} value={value.imagenUrl} onChange={event => field('imagenUrl', event.target.value)} placeholder="https://…" /></label>
      <label className="check-field"><input type="checkbox" checked={value.destacado} onChange={event => field('destacado', event.target.checked)} /> Mostrar como favorito</label>
      <label className="check-field"><input type="checkbox" checked={value.activo} onChange={event => field('activo', event.target.checked)} /> Visible en la tienda</label>
      <div className="form-actions wide-field"><button type="button" className="admin-secondary" onClick={onClose}>Cancelar</button><button className="admin-primary" disabled={saving}>{saving ? 'Guardando…' : product ? 'Guardar cambios' : 'Agregar producto'}</button></div>
    </form>
  </section></div>;
}

function CategoryEditor({ category, value, setValue, saving, onClose, onSubmit }: {
  category: Category | null; value: { nombre: string; descripcion: string; activa: boolean; orden: string };
  setValue: (value: { nombre: string; descripcion: string; activa: boolean; orden: string }) => void;
  saving: boolean; onClose: () => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return <div className="editor-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className="editor-modal category-editor" role="dialog" aria-modal="true" aria-labelledby="category-editor-title">
    <div className="editor-heading"><div><small className="eyebrow">CATÁLOGO</small><h2 id="category-editor-title">{category ? 'Editar categoría' : 'Nueva categoría'}</h2><p>Organiza productos similares en la tienda.</p></div><button onClick={onClose} aria-label="Cerrar">×</button></div>
    <form className="admin-form" onSubmit={onSubmit}><label className="wide-field">Nombre<input required minLength={2} maxLength={100} value={value.nombre} onChange={event => setValue({ ...value, nombre: event.target.value })} /></label><label className="wide-field">Descripción<textarea rows={3} maxLength={500} value={value.descripcion} onChange={event => setValue({ ...value, descripcion: event.target.value })} /></label><label>Orden de aparición<input type="number" min="0" value={value.orden} onChange={event => setValue({ ...value, orden: event.target.value })} /></label>{category && <label className="check-field"><input type="checkbox" checked={value.activa} onChange={event => setValue({ ...value, activa: event.target.checked })} /> Categoría activa</label>}<div className="form-actions wide-field"><button type="button" className="admin-secondary" onClick={onClose}>Cancelar</button><button className="admin-primary" disabled={saving}>{category ? 'Guardar cambios' : 'Crear categoría'}</button></div></form>
  </section></div>;
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  return <span className={`status-badge status-${normalized.replaceAll('_', '-')}`}>{status.replaceAll('_', ' ')}</span>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="admin-empty"><span aria-hidden="true">✳</span><h4>{title}</h4><p>{detail}</p></div>;
}
