import { createContext, useCallback, useContext } from 'react';

export const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function useNotifyToast(setToast) {
  return useCallback((message) => {
    setToast(message);
    window.clearTimeout(useNotifyToast.timer);
    useNotifyToast.timer = window.setTimeout(() => setToast(''), 3000);
  }, [setToast]);
}
