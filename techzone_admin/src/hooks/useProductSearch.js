import { useCallback, useEffect, useState } from 'react';
import api from '../api/axiosClient';

export default function useProductSearch({ q = '', category = '', status = '', page = 1, limit = 12 }) {
  const [result, setResult] = useState({ data: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setLoading(true);
    setError('');
    api.get('/products', {
      params: { q, category, status, page, limit },
      signal: controller.signal,
    }).then((response) => {
      if (current) setResult(response.data);
    }).catch((err) => {
      if (!current || controller.signal.aborted) return;
      setError(err.response?.data?.message || 'Không thể tải danh sách sản phẩm.');
    }).finally(() => {
      if (current) setLoading(false);
    });

    return () => {
      current = false;
      controller.abort();
    };
  }, [q, category, status, page, limit, revision]);

  return { ...result, loading, error, retry };
}
