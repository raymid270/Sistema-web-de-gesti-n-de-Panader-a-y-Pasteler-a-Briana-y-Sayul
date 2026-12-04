import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from './main-layout';
import { CatalogView } from '../features/catalogo/views/catalog-view';
import { AdminView } from '../features/admin/admin-view';

export const router = createBrowserRouter([
  { path: '/', element: <MainLayout />, children: [{ index: true, element: <CatalogView /> }] },
  { path: '/admin', element: <AdminView /> },
]);
