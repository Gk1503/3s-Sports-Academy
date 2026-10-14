import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSeo } from '../../hooks/useSeo';
import { Input } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { Brand } from '../../components/public/Navbar';
import '../../styles/portal.css'; // .auth layout styles

const schema = z.object({
  identifier: z.string().trim().min(3, 'Enter your username or email'),
  password: z.string().min(1, 'Enter your password'),
});

export default function LoginPage() {
  useSeo({ title: 'Portal Login', noindex: true });
  const { login, status, user } = useAuth();
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/portal';
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  if (status === 'authenticated' && user) return <Navigate to={user.mustChangePassword ? '/portal/account' : from} replace />;

  const onSubmit = async ({ identifier, password }) => {
    setError('');
    try {
      const u = await login(identifier, password);
      navigate(u.mustChangePassword ? '/portal/account' : from, { replace: true });
    } catch (err) {
      setError(err.status === 429 ? 'Too many sign-in attempts. Please wait a few minutes and try again.' : err.message);
    }
  };

  return (
    <div className="auth">
      <div className="auth__media">
        <img src="/media/site/about-team.webp" alt="" />
        <div className="auth__media-text">
          <Brand />
          <p>Train. Perform. Excel. The Digital Way.</p>
        </div>
      </div>
      <div className="auth__panel">
        <div className="auth__card">
          <div className="auth__mobile-brand"><Brand light={false} /></div>
          <h1>Sign in to the portal</h1>
          <p className="muted">For academy staff, students and parents with an academy account.</p>
          {error && <Alert tone="danger">{error}</Alert>}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="stack" style={{ marginTop: 16 }}>
            <Input label="Username or email" autoComplete="username" autoFocus error={errors.identifier?.message} {...register('identifier')} />
            <div className="password-field">
              <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" error={errors.password?.message} {...register('password')} />
              <button type="button" className="password-field__toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <Button type="submit" size="lg" block icon={LogIn} loading={isSubmitting}>Sign in</Button>
          </form>
          <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginTop: 20 }}>
            Forgot your password or need an account? Please contact the academy administrator.
          </p>
          <a href="/" className="muted" style={{ fontSize: 'var(--fs-sm)', display: 'inline-flex', alignItems: 'center', minHeight: 32 }}>← Back to website</a>
        </div>
      </div>
    </div>
  );
}
