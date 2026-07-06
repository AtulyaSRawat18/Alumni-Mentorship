import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);
let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback(id => setToasts(items => items.filter(item => item.id !== id)), []);
  const notify = useCallback((message, type = 'success') => {
    const id = ++toastId;
    setToasts(items => [...items, { id, message, type }]);
    setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);
  const value = useMemo(() => ({ notify }), [notify]);
  return <ToastContext.Provider value={value}>
    {children}
    <div className="toast-stack" aria-live="polite">
      {toasts.map(toast => <button key={toast.id} className={`toast toast--${toast.type}`} onClick={() => dismiss(toast.id)}>{toast.message}<span>×</span></button>)}
    </div>
  </ToastContext.Provider>;
}

export const useToast = () => useContext(ToastContext);
