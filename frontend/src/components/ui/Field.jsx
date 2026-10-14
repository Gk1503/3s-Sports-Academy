import { forwardRef, useId } from 'react';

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

export const Input = forwardRef(function Input({ label, required, hint, error, className, ...props }, ref) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <Wrapper id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input ref={ref} id={id} className="input" aria-invalid={error ? 'true' : undefined} aria-required={required || undefined} aria-describedby={describe(id, error, hint)} {...props} />
    </Wrapper>
  );
});

export const Select = forwardRef(function Select({ label, required, hint, error, className, options = [], placeholder, children, ...props }, ref) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <Wrapper id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select ref={ref} id={id} className="select" aria-invalid={error ? 'true' : undefined} aria-describedby={describe(id, error, hint)} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        {children}
      </select>
    </Wrapper>
  );
});

export const Textarea = forwardRef(function Textarea({ label, required, hint, error, className, ...props }, ref) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <Wrapper id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea ref={ref} id={id} className="textarea" aria-invalid={error ? 'true' : undefined} aria-describedby={describe(id, error, hint)} {...props} />
    </Wrapper>
  );
});

export const Checkbox = forwardRef(function Checkbox({ label, ...props }, ref) {
  return (
    <label className="check">
      <input ref={ref} type="checkbox" {...props} />
      <span>{label}</span>
    </label>
  );
});

/** Honeypot field for public forms: hidden from people, often filled by bots. */
export const Honeypot = forwardRef(function Honeypot(props, ref) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>
        Website
        <input ref={ref} type="text" tabIndex={-1} autoComplete="off" {...props} />
      </label>
    </div>
  );
});
