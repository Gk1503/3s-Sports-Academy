import { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Textarea } from './Field';

/** Confirmation dialog. Set requireReason to collect a reason (passed to onConfirm). */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', tone = 'danger', loading, requireReason, reasonLabel = 'Reason' }) {
  const [reason, setReason] = useState('');
  const invalid = requireReason && reason.trim().length < 3;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} disabled={invalid} onClick={() => onConfirm(reason.trim())} data-autofocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0 }}>{message}</p>
      {requireReason && (
        <Textarea label={reasonLabel} required value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="mt" style={{ marginTop: 12 }} maxLength={300} />
      )}
    </Modal>
  );
}
