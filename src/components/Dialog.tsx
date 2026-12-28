import { useEffect, useRef, type ReactNode } from 'react';

type Props = { label: string; onClose: () => void; className?: string; children: ReactNode };
/** The browser's own modal dialog: it traps focus, closes with Escape and returns focus afterwards. */
export function Dialog({ label, onClose, className = 'max-w-2xl', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const back = document.activeElement as HTMLElement | null;
    dialog.showModal();
    document.body.classList.add('dialog-open');
    return () => { document.body.classList.remove('dialog-open'); dialog.close(); back?.focus?.(); };
  }, []);
  return <dialog ref={ref} aria-label={label} className={`site-dialog ${className}`} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
    <div className="site-dialog-body">{children}</div>
  </dialog>;
}
