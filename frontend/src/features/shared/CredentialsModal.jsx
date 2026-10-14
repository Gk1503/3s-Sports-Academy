import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';

/** Shows a one-time temporary password. It is never retrievable again. */
export function CredentialsModal({ creds, onClose }) {
  if (!creds) return null;
  const text = `Username: ${creds.username}\nTemporary password: ${creds.tempPassword}`;
  return (
    <Modal open onClose={onClose} title="Login details" footer={<Button onClick={onClose}>Done</Button>}>
      <Alert tone="warning">Share these details securely. The temporary password is shown only once and must be changed at first sign-in.</Alert>
      <dl className="kv" style={{ marginTop: 16 }}>
        <dt>Username</dt><dd><code>{creds.username}</code></dd>
        <dt>Temporary password</dt><dd><code>{creds.tempPassword}</code></dd>
      </dl>
      <Button variant="outline" size="sm" icon={Copy} style={{ marginTop: 16 }} onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Copied to clipboard'))}>Copy</Button>
    </Modal>
  );
}
