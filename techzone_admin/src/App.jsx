import { Navigate, Route, Routes } from 'react-router-dom';
import ProductTable from './components/ProductTable';
import products from './data/sample';
import './App.css';

export default function App() {
  return (
    <>
      <header className="app-header">TechZone Admin</header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/products" replace />} />
          <Route
            path="/products"
            element={
              <>
                <div className="page-header">
                  <h1>Sản phẩm</h1>
                  <button type="button" data-testid="add-button" className="btn-primary">
                    Thêm sản phẩm
                  </button>
                </div>
                <ProductTable products={products} />
              </>
            }
          />
        </Routes>
      </main>
    </>
  );
}