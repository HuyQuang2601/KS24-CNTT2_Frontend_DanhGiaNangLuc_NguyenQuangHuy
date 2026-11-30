import { categoryNames } from '../data/sample';
import { Link } from 'react-router-dom';

export default function ProductRow({ product, onDelete }) {
  const formattedPrice = `${new Intl.NumberFormat('vi-VN').format(product.price)} ₫`;
  const isOutOfStock = Number(product.stock) === 0;
  const isActive = product.status === 'active';

  return (
    <tr data-testid="product-row">
      <td data-label="Tên">{product.name}</td>
      <td data-label="SKU">{product.sku}</td>
      <td data-label="Danh mục">{categoryNames[product.category] || product.category}</td>
      <td data-label="Giá">{formattedPrice}</td>
      <td data-label="Tồn kho">
        {isOutOfStock ? <span className="out-of-stock">Tạm hết</span> : product.stock}
      </td>
      <td data-label="Trạng thái">
        <span
          data-testid="product-status"
          className={`status-badge ${isActive ? 'status-active' : 'status-inactive'}`}
        >
          {isActive ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}
        </span>
      </td>
      <td data-label="Thao tác">
        <Link to={`/products/${product.id}/edit`} data-testid="edit-button" className="btn-edit">Sửa</Link>
        <button type="button" data-testid="delete-button" className="btn-delete" onClick={() => onDelete?.(product)}>Xoá</button>
      </td>
    </tr>
  );
}
