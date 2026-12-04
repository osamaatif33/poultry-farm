import { useCallback, useRef, useState } from 'react';
import Icon from './Icons.jsx';

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const show = useCallback((message, type = 'success') => {
    setToast({ message, type });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const node = toast ? (
    <div className={`toast toast-${toast.type}`}>
      <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={18} />
      <span>{toast.message}</span>
    </div>
  ) : null;

  return { show, node };
}
