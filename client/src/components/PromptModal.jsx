import { useEffect, useRef, useState } from 'react';

/**
 * Accessible modal dialog replacing native window.prompt / window.confirm.
 */
export default function PromptModal({
  open,
  title,
  description,
  inputLabel,
  placeholder = '',
  required = false,
  minLength = 0,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  showInput = true,
  onConfirm,
  onClose,
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setValue('');
    setError('');
    const timer = setTimeout(() => {
      if (showInput) inputRef.current?.focus();
      else confirmRef.current?.focus();
    }, 0);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, showInput, onClose]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (showInput && required && !trimmed) {
      setError('This field is required.');
      return;
    }
    if (showInput && minLength > 0 && trimmed.length < minLength) {
      setError(`Enter at least ${minLength} characters.`);
      return;
    }
    onConfirm(showInput ? trimmed : true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sb-modal-title"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 130,
        background: 'rgba(16, 42, 35, 0.45)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <form
        className="card"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 420, padding: 22 }}
      >
        <h3 id="sb-modal-title" style={{ margin: 0 }}>{title}</h3>
        {description && <p style={{ margin: 0, color: 'var(--mut)', fontSize: 14 }}>{description}</p>}
        {showInput && (
          <label>
            {inputLabel}
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(''); }}
              placeholder={placeholder}
              maxLength={300}
            />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="btn ghost" onClick={onClose}>{cancelLabel}</button>
          <button ref={confirmRef} type="submit" className="btn">{confirmLabel}</button>
        </div>
      </form>
    </div>
  );
}
