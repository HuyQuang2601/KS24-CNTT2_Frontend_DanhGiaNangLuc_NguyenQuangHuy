import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient';
import ProductTable from '../components/ProductTable';
import useDebouncedValue from '../hooks/useDebouncedValue';
import useProductSearch from '../hooks/useProductSearch';
import { useToast } from '../context/ToastContext';

const LIMIT = 12;

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const status = searchParams.get('status') || '';
  const rawPage = searchParams.get('page');
  const parsedPage = Number.parseInt(rawPage || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const [searchText, setSearchText] = useState(q);
  const lastUrlQuery = useRef(q);
  const debouncedSearch = useDebouncedValue(searchText, 300);
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const notify = useToast();
  const { data: products, total, loading, error, retry } = useProductSearch({ q, category, status, page, limit: LIMIT });
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  useEffect(() => setSearchText(q), [q]);

  useEffect(() => {
    if (q !== lastUrlQuery.current) {
      lastUrlQuery.current = q;
      setSearchText(q);
      return;
    }
    const cleaned = debouncedSearch.trim();
    if (cleaned === q) return;
    const next = new URLSearchParams(searchParams);
    if (cleaned) next.set('q', cleaned);
    else next.delete('q');
    next.delete('page');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, q, searchParams, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/categories', { signal: controller.signal })
      .then((response) => setCategories(response.data))
      .catch((err) => {
        if (!controller.signal.aborted) setCategoryError(err.response?.data?.message || 'Không thể tải danh mục.');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const invalidPage = rawPage !== null && (!/^\d+$/.test(rawPage) || Number(rawPage) < 1);
    if (!loading && (invalidPage || page > totalPages)) {
      const next = new URLSearchParams(searchParams);
      next.set('page', String(invalidPage ? 1 : totalPages));
      setSearchParams(next, { replace: true });
    }
  }, [loading, total, page, totalPages, rawPage, searchParams, setSearchParams]);

  const updateParams = (changes, { replace = false } = {}) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value == null) next.delete(key);
      else next.set(key, String(value));
    });
    setSearchParams(next, { replace });
  };

  const handleDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${pendingDelete.id}`);
      setPendingDelete(null);
      notify('Đã xoá sản phẩm');
      // Reload current URL; when the last row on a page is deleted, clamp to the prior page.
      if (products.length === 1 && page > 1) updateParams({ page: page - 1 });
      else retry();
    } catch (err) {
      setPendingDelete(null);
      notify(err.response?.data?.message || 'Không thể xoá sản phẩm.');
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = useMemo(() => Boolean(q || category || status), [q, category, status]);

  return (
    <>
      <div className="page-header">
        <h1>Sản phẩm</h1>
        <Link to="/products/new" data-testid="add-button" className="btn-primary">Thêm sản phẩm</Link>
      </div>

      <section className="filters" aria-label="Tìm kiếm và lọc sản phẩm">
        <label className="search-field">Tìm kiếm
          <input
            data-testid="search-input"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Tên sản phẩm hoặc SKU"
          />
        </label>
        <label>Danh mục
          <select data-testid="category-filter" value={category} onChange={(event) => updateParams({ category: event.target.value, page: '' })}>
            <option value="">Tất cả</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>Trạng thái
          <select data-testid="status-filter" value={status} onChange={(event) => updateParams({ status: event.target.value, page: '' })}>
            <option value="">Tất cả</option>
            <option value="active">Đang kinh doanh</option>
            <option value="inactive">Ngừng kinh doanh</option>
          </select>
        </label>
        {filtersActive && <button className="btn-secondary" type="button" onClick={() => { setSearchText(''); setSearchParams({}, { replace: true }); }}>Xoá bộ lọc</button>}
      </section>

      {categoryError && <p className="inline-error" role="alert">{categoryError}</p>}
      {loading ? <p className="state-message" role="status">Đang tải sản phẩm…</p> : error ? (
        <div className="state-message error-state" data-testid="error-message" role="alert">
          <p>{error}</p><button type="button" data-testid="retry-button" className="btn-primary" onClick={retry}>Thử lại</button>
        </div>
      ) : products.length === 0 ? (
        <p className="state-message" data-testid="empty-state">Không có sản phẩm nào.</p>
      ) : (
        <ProductTable products={products} onDelete={setPendingDelete} />
      )}

      <nav className="pagination" data-testid="pagination" aria-label="Phân trang">
        <button data-testid="page-prev" type="button" className="btn-secondary" disabled={page <= 1 || loading} onClick={() => updateParams({ page: page - 1 })}>Trước</button>
        <span data-testid="page-current">{page} / {totalPages}</span>
        <button data-testid="page-next" type="button" className="btn-secondary" disabled={page >= totalPages || loading} onClick={() => updateParams({ page: page + 1 })}>Sau</button>
      </nav>

      {pendingDelete && <div className="dialog-backdrop" role="presentation">
        <section className="confirm-dialog" data-testid="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <h2 id="confirm-title">Xoá sản phẩm?</h2>
          <p>Bạn có chắc muốn xoá “{pendingDelete.name}” không?</p>
          <div className="dialog-actions">
            <button data-testid="confirm-no" type="button" className="btn-secondary" disabled={deleting} onClick={() => setPendingDelete(null)}>Huỷ</button>
            <button data-testid="confirm-yes" type="button" className="btn-danger" disabled={deleting} onClick={handleDelete}>{deleting ? 'Đang xoá…' : 'Đồng ý'}</button>
          </div>
        </section>
      </div>}
    </>
  );
}
