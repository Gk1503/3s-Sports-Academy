import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/misc';
import { Input } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number'),
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export default function AccountPage() {
  useDocumentTitle('Account');
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async ({ currentPassword, newPassword }) => {
    setError('');
    try {
      const res = await api.post('/auth/change-password', { currentPassword, newPassword });
      setUser(res.data.data);
      reset();
      toast.success('Password changed. Other sessions have been signed out.');
      if (user.mustChangePassword) navigate('/portal', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };
  const logoutAll = async () => {
    await api.post('/auth/logout-all').catch(() => {});
    await logout();
    navigate('/login');
  };
  return (
    <>
      <PageHeader title="Account" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Account' }]} />
      {user.mustChangePassword && <div style={{ marginBottom: 16 }}><Alert tone="warning">Please choose a new password to continue. Your current password is temporary.</Alert></div>}
      <div className="two-col">
        <section className="card"><div className="card__body">
          <h2 className="card__title" style={{ marginBottom: 12 }}>Profile</h2>
          <dl className="kv"><dt>Name</dt><dd>{user.name}</dd><dt>Username</dt><dd>@{user.username}</dd><dt>Email</dt><dd>{user.email || '—'}</dd><dt>Role</dt><dd>{ROLE_LABELS[user.role]}</dd></dl>
          <hr className="divider" />
          <Button variant="outline" icon={LogOut} onClick={logoutAll}>Sign out of all devices</Button>
        </div></section>
        <section className="card"><div className="card__body">
          <h2 className="card__title" style={{ marginBottom: 12 }}>Change password</h2>
          {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="stack">
            <Input label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
            <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters with a letter and a number" error={errors.newPassword?.message} {...register('newPassword')} />
            <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
            <Button type="submit" loading={isSubmitting}>Update password</Button>
          </form>
        </div></section>
      </div>
    </>
  );
}
