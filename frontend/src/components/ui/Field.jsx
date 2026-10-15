import { useId } from 'react';

function Wrapper({ id, label, required, hint, error, className = '', children }) {
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}
          {required && <span className="req" aria-hidden>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="field__error" id={`${id}-error`} role="alert">{error}</span>
      ) : (
        hint && <span className="field__hint" id={`${id}-hint`}>{hint}</span>
      )}
    </div>
  );
}

const describe = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Input({ label, required, hint, error, className, ...props }) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <Wrapper id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input id={id} className="input" aria-invalid={error ? 'true' : undefined} aria-required={required || undefined} aria-describedby={describe(id, error, hint)} {...props} />
    </Wrapper>
  );
}

export function Textarea({ label, required, hint, error, className, ...props }) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <Wrapper id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea id={id} className="textarea" aria-invalid={error ? 'true' : undefined} aria-required={required || undefined} aria-describedby={describe(id, error, hint)} {...props} />
    </Wrapper>
  );
}
