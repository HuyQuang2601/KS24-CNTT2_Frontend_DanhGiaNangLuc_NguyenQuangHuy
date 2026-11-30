import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ToastContext, useNotifyToast } from './context/ToastContext';
import ProductListPage from './pages/ProductListPage';
import ProductFormPage from './pages/ProductFormPage';
import './App.css';

export default function App() {
  const [toast, setToast] = useState('');
  const notify = useNotifyToast(setToast);

  return (
    <ToastContext.Provider value={notify}>
      <header className="app-header">TechZone Admin</header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/products" replace />} />
          <Route path="/products" element={<ProductListPage />} />
          <Route path="/products/new" element={<ProductFormPage mode="create" />} />
          <Route path="/products/:id/edit" element={<ProductFormPage mode="edit" />} />
          <Route path="*" element={<Navigate to="/products" replace />} />
        </Routes>
      </main>
      {toast && <div className="toast" data-testid="toast" role="status">{toast}</div>}
    </ToastContext.Provider>
  );
}
