import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { upload, mediaUrl } from '../../services/api';
import { Button } from '../ui/Button';

const MAX_MB = 8;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Uploads to the storage API and returns the stored image reference via onChange. */
export function ImageUpload({ value, onChange, folder = 'site', label = 'Image' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  async function handle(file) {
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error('Please choose a JPEG, PNG or WebP image.');
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Image must be smaller than ${MAX_MB}MB.`);
    setBusy(true);
    try {
      onChange(await upload(file, folder));
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <div className="image-upload">
        <div className="image-upload__preview">{value?.url ? <img src={mediaUrl(value.thumbUrl || value.url)} alt="" /> : <ImagePlus size={24} aria-hidden />}</div>
        <div className="row">
          <input ref={input} type="file" accept={TYPES.join(',')} hidden onChange={(e) => handle(e.target.files?.[0])} />
          <Button variant="outline" size="sm" icon={Upload} loading={busy} onClick={() => input.current?.click()}>{value?.url ? 'Replace' : 'Upload'}</Button>
          {value?.url && <Button variant="ghost" size="sm" icon={Trash2} onClick={() => onChange(null)}>Remove</Button>}
        </div>
      </div>
      <span className="field__hint">JPEG, PNG or WebP up to {MAX_MB}MB. Images are resized and optimised automatically.</span>
    </div>
  );
}
