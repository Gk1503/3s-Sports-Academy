import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Input, Select, Textarea, Checkbox } from '../ui/Field';
import { Button } from '../ui/Button';
import { ImageUpload } from './ImageUpload';
import { titleCase, toInputDate } from '../../utils/format';

/**
 * Config-driven form used by CMS resources.
 * field: { name, label, type: text|textarea|number|checkbox|select|image|list|date|datetime|chips, required, options, hint, span, folder, toForm?, toApi? }
 */
export function FormBuilder({ fields, initial, onSubmit, submitting, submitLabel = 'Save', onCancel, serverErrors }) {
  const defaults = Object.fromEntries(fields.map((f) => [f.name, toFormValue(f, initial?.[f.name])]));
  const { register, control, handleSubmit, setError, reset, formState: { errors } } = useForm({ defaultValues: defaults });

  useEffect(() => {
    reset(Object.fromEntries(fields.map((f) => [f.name, toFormValue(f, initial?.[f.name])])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  useEffect(() => {
    serverErrors?.forEach((d) => {
      const name = d.path?.split('.')[0];
      if (fields.some((f) => f.name === name)) setError(name, { message: d.message });
    });
  }, [serverErrors, fields, setError]);

  const submit = (values) => onSubmit(Object.fromEntries(fields.map((f) => [f.name, toApiValue(f, values[f.name])]).filter(([, v]) => v !== undefined)));

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="form-grid">
        {fields.map((f) => {
          const rules = { required: f.required ? `${f.label} is required` : false };
          const err = errors[f.name]?.message;
          const cls = f.span === 2 || ['textarea', 'list', 'image', 'chips'].includes(f.type) ? 'span-2' : '';
          switch (f.type) {
            case 'textarea':
              return <Textarea key={f.name} className={cls} label={f.label} required={f.required} hint={f.hint} error={err} rows={f.rows || 4} {...register(f.name, rules)} />;
            case 'list':
              return <Textarea key={f.name} className={cls} label={f.label} hint={f.hint || 'One item per line'} error={err} rows={4} {...register(f.name, rules)} />;
            case 'number':
              return <Input key={f.name} className={cls} type="number" step={f.step || 'any'} label={f.label} required={f.required} hint={f.hint} error={err} {...register(f.name, rules)} />;
            case 'date':
            case 'datetime':
              return <Input key={f.name} className={cls} type={f.type === 'date' ? 'date' : 'datetime-local'} label={f.label} required={f.required} hint={f.hint} error={err} {...register(f.name, rules)} />;
            case 'select':
              return (
                <Select key={f.name} className={cls} label={f.label} required={f.required} hint={f.hint} error={err} placeholder={f.placeholder ?? (f.required ? undefined : '—')}
                  options={(f.options || []).map((o) => (typeof o === 'string' ? { value: o, label: titleCase(o) } : o))} {...register(f.name, rules)} />
              );
            case 'checkbox':
              return <div key={f.name} className={cls} style={{ alignSelf: 'end' }}><Checkbox label={f.label} {...register(f.name)} /></div>;
            case 'image':
              return <div key={f.name} className={cls}><Controller control={control} name={f.name} render={({ field }) => <ImageUpload label={f.label} folder={f.folder} value={field.value} onChange={field.onChange} />} /></div>;
            case 'chips':
              return (
                <div key={f.name} className={`field ${cls}`}>
                  <span className="field__label">{f.label}</span>
                  <Controller control={control} name={f.name} render={({ field }) => (
                    <div className="chip-group" role="group" aria-label={f.label}>
                      {f.options.map((o) => {
                        const value = typeof o === 'string' ? o : o.value;
                        const on = field.value?.includes(value);
                        return <button key={value} type="button" className="chip" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((v) => v !== value) : [...(field.value || []), value])}>{typeof o === 'string' ? titleCase(o) : o.label}</button>;
                      })}
                    </div>
                  )} />
                  {f.hint && <span className="field__hint">{f.hint}</span>}
                </div>
              );
            default:
              return <Input key={f.name} className={cls} label={f.label} required={f.required} hint={f.hint} error={err} maxLength={f.maxLength} {...register(f.name, rules)} />;
          }
        })}
      </div>
      <div className="form-actions">
        {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={submitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}

function toFormValue(f, v) {
  if (f.toForm) return f.toForm(v);
  switch (f.type) {
    case 'list': return (v || []).join('\n');
    case 'checkbox': return v ?? f.default ?? false;
    case 'date': return toInputDate(v);
    case 'datetime': return v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    case 'image': return v || null;
    case 'chips': return v || [];
    case 'select': return v?._id ?? v ?? f.default ?? '';
    default: return v ?? f.default ?? '';
  }
}

function toApiValue(f, v) {
  if (f.toApi) return f.toApi(v);
  switch (f.type) {
    case 'list': return v.split('\n').map((s) => s.trim()).filter(Boolean);
    case 'number': return v === '' || v === null ? undefined : Number(v);
    case 'datetime': return v ? new Date(v).toISOString() : undefined;
    case 'date': return v || (f.nullable ? null : undefined);
    case 'select': return v === '' ? (f.nullable ? null : undefined) : v;
    case 'image': return v;
    default: return typeof v === 'string' ? v.trim() : v;
  }
}
