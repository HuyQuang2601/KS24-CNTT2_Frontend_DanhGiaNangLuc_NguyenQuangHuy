import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient';
import { useToast } from '../context/ToastContext';

const blankProduct = { name: '', sku: '', category: '', price: '', stock: '', status: 'active' };

function validate(values) {
  const errors = {};
  const name = values.name.trim();
  if (name.length < 3 || name.length > 100) errors.name = 'Tên sản phẩm phải từ 3 đến 100 ký tự.';
  if (!/^[A-Z]{4}-\d{3}$/.test(values.sku)) errors.sku = 'SKU phải có dạng ABCD-123 (4 chữ in hoa và 3 chữ số).';
  if (!values.category) errors.category = 'Vui lòng chọn danh mục.';
  if (values.price === '' || !Number.isFinite(Number(values.price)) || Number(values.price) <= 0) errors.price = 'Giá phải là số lớn hơn 0.';
  if (values.stock === '' || !Number.isInteger(Number(values.stock)) || Number(values.stock) < 0) errors.stock = 'Tồn kho phải là số nguyên không âm.';
  if (!['active', 'inactive'].includes(values.status)) errors.status = 'Vui lòng chọn trạng thái hợp lệ.';
  return errors;
}

export default function ProductFormPage({ mode }) {
  const isEdit = mode === 'edit';
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [values, setValues] = useState(blankProduct);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [pageError, setPageError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const submitLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/categories', { signal: controller.signal })
      .then((response) => setCategories(response.data))
      .catch((err) => {
        if (!controller.signal.aborted) setPageError(err.response?.data?.message || 'Không thể tải danh mục.');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!isEdit) return undefined;
    const controller = new AbortController();
    setLoading(true);
    api.get(`/products/${id}`, { signal: controller.signal })
      .then(({ data }) => setValues({
        name: data.name ?? '', sku: data.sku ?? '', category: data.category ?? '',
        price: String(data.price ?? ''), stock: String(data.stock ?? ''), status: data.status ?? 'active',
      }))
      .catch((err) => {
        if (!controller.signal.aborted) setPageError(err.response?.status === 404 ? 'Không tìm thấy sản phẩm' : (err.response?.data?.message || 'Không thể tải sản phẩm.'));
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, isEdit]);

  const change = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitLock.current || loading) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setPageError('');
    if (Object.keys(nextErrors).length) return;

    submitLock.current = true;
    setSaving(true);
    const body = {
      name: values.name.trim(), sku: values.sku, category: values.category,
      price: Number(values.price), stock: Number(values.stock), status: values.status,
    };
    try {
      if (isEdit) await api.put(`/products/${id}`, body);
      else await api.post('/products', body);
      notify(isEdit ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm');
      navigate('/products');
    } catch (err) {
      const serverError = err.response?.data;
      if (err.response?.status === 404) setPageError('Không tìm thấy sản phẩm');
      else if (serverError?.field) setErrors((current) => ({ ...current, [serverError.field]: serverError.message }));
      else setPageError(serverError?.message || 'Không thể lưu sản phẩm. Vui lòng thử lại.');
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  };

  const field = (name, label, control) => (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      {control}
      {errors[name] && <p className="field-error" data-testid={`field-error-${name}`} role="alert">{errors[name]}</p>}
    </div>
  );

  if (loading) return <p className="state-message" role="status">Đang tải sản phẩm…</p>;

  return (
    <section className="form-page">
      <div className="page-header">
        <h1>{isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h1>
        <Link className="btn-secondary" to="/products">Quay lại</Link>
      </div>
      {pageError && <p className="inline-error" role="alert">{pageError}</p>}
      <form data-testid="product-form" className="product-form" onSubmit={submit} noValidate>
        {field('name', 'Tên sản phẩm', <input id="name" name="name" value={values.name} onChange={change} maxLength={120} />)}
        {field('sku', 'SKU', <input id="sku" name="sku" value={values.sku} onChange={change} placeholder="ABCD-123" />)}
        {field('category', 'Danh mục', <select id="category" name="category" value={values.category} onChange={change}>
          <option value="">Chọn danh mục</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>)}
        {field('price', 'Giá (₫)', <input id="price" name="price" type="number" min="0.01" step="any" value={values.price} onChange={change} />)}
        {field('stock', 'Tồn kho', <input id="stock" name="stock" type="number" min="0" step="1" value={values.stock} onChange={change} />)}
        {field('status', 'Trạng thái', <select id="status" name="status" value={values.status} onChange={change}>
          <option value="active">Đang kinh doanh</option><option value="inactive">Ngừng kinh doanh</option>
        </select>)}
        <div className="form-actions">
          <button data-testid="submit-button" type="submit" className="btn-primary" disabled={saving || loading}>{saving ? 'Đang lưu…' : 'Lưu sản phẩm'}</button>
          <Link className="btn-secondary" to="/products">Huỷ</Link>
        </div>
      </form>
    </section>
  );
}
