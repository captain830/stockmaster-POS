import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden
      />
      {/* FIX: Added flex-col max-h-[90vh] to restrict height and allow internal scrolling */}
      <div className="relative z-10 w-full max-w-lg bg-card rounded-lg border shadow-xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-5 border-b shrink-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="hover:bg-muted rounded-md p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
        
        {/* FIX: Added overflow-y-auto so the form scrolls inside the modal */}
        <div className="p-5 overflow-y-auto">
          {children}
        </div>
        
        {footer && <div className="p-5 border-t flex justify-end gap-2 shrink-0">{footer}</div>}
      </div>
    </div>
  );
}