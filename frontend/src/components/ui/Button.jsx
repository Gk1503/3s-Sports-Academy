import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

/** Button that can render as a router Link (to), anchor (href) or button. */
export const Button = forwardRef(function Button(
  { variant = 'primary', size, block, icon: Icon, iconRight: IconRight, loading, to, href, className = '', children, disabled, type = 'button', ...rest },
  ref,
) {
  const cls = ['btn', `btn--${variant}`, size && `btn--${size}`, block && 'btn--block', !children && 'btn--icon', className].filter(Boolean).join(' ');
  const content = (
    <>
      {loading ? <span className={`spinner ${variant === 'primary' || variant === 'navy' || variant === 'danger' ? 'spinner--light' : ''}`} style={{ width: 16, height: 16 }} aria-hidden /> : Icon && <Icon size={18} aria-hidden />}
      {children}
      {IconRight && <IconRight size={18} aria-hidden />}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{content}</Link>;
  if (href) return <a ref={ref} href={href} className={cls} {...rest}>{content}</a>;
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});
