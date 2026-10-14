import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Pencil, Trash2, Upload, FolderCog } from 'lucide-react';
import { toast } from 'sonner';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { del, patch, post, put, upload, mediaUrl } from '../../services/api';
import { PageHeader, Toolbar } from '../../components/ui/misc';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Field';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge, EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { ContentManager } from '../../components/portal/ContentManager';

export default function GalleryAdminPage() {
  useDocumentTitle('Gallery');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [managingCats, setManagingCats] = useState(false);
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef(null);
  const cats = useApiQuery('/gallery/categories', { limit: 100, sort: 'order' });
  const items = useApiQuery('/gallery', { category: category || undefined, limit: 100, sort: 'order' }, { keepPrevious: true });
  const list = items.data?.data || [];
  const inv = ['/gallery', '/public'];
  const save = useApiMutation(({ id, body }) => patch(`/gallery/${id}`, body), { invalidate: inv, success: 'Saved', onSuccess: () => setEditing(null) });
  const remove = useApiMutation((id) => del(`/gallery/${id}`), { invalidate: inv, success: 'Photo deleted', onSuccess: () => setRemoving(null) });
  const reorder = useApiMutation((ids) => put('/gallery/reorder', { ids }), { invalidate: inv });

  async function onFiles(files) {
    if (!category) return toast.error('Choose a category first, then upload photos into it.');
    const arr = [...files];
    setUploading(arr.length);
    let ok = 0;
    for (const file of arr) {
      try {
        const media = await upload(file, 'gallery');
        await post('/gallery', { category, media, caption: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '), order: list.length + ok + 1, isPublished: true });
        ok++;
      } catch (err) {
        toast.error(`${file.name}: ${err.message}`);
      }
      setUploading((n) => n - 1);
    }
    if (ok) toast.success(`${ok} photo(s) uploaded`);
    items.refetch();
    if (fileRef.current) fileRef.current.value = '';
  }

  const move = (i, dir) => {
    const ids = list.map((x) => x._id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    reorder.mutate(ids);
  };

  return (
    <>
      <PageHeader title="Gallery" subtitle="Upload, caption, categorise, reorder and publish website photos" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Gallery' }]}
        actions={<Button variant="outline" icon={FolderCog} onClick={() => setManagingCats(true)}>Categories</Button>} />
      <div className="card">
        <Toolbar>
          <select className="select" aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {cats.data?.data?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <span className="cell-sub">{list.length} item(s){category ? ' · use arrows to reorder' : ''}</span>
          <div className="toolbar__grow" />
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          <Button icon={Upload} loading={uploading > 0} onClick={() => (category ? fileRef.current?.click() : toast.error('Choose a category first'))}>
            {uploading ? `Uploading ${uploading}…` : 'Upload photos'}
          </Button>
        </Toolbar>
        {items.isLoading && <div className="admin-gallery">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={220} />)}</div>}
        {items.isError && <ErrorState error={items.error} onRetry={items.refetch} />}
        {!items.isLoading && list.length === 0 && <EmptyState title="No photos here yet" message="Choose a category and upload photos." />}
        <div className="admin-gallery">
          {list.map((g, i) => (
            <figure key={g._id} className="admin-tile" style={{ margin: 0 }}>
              <div className="admin-tile__img">
                <img src={mediaUrl(g.media.thumbUrl || g.media.url)} alt={g.caption || ''} loading="lazy" />
                {g.isPublished ? <Badge tone="success">Published</Badge> : <Badge>Hidden</Badge>}
              </div>
              <figcaption className="admin-tile__body">
                <strong>{g.caption || <span className="muted">No caption</span>}</strong>
                <span className="muted">{g.category?.name}{g.kind === 'video' ? ' · video' : ''}</span>
                <div className="admin-tile__actions">
                  {category && <Button variant="ghost" size="sm" icon={ArrowLeft} aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} />}
                  {category && <Button variant="ghost" size="sm" icon={ArrowRight} aria-label="Move later" disabled={i === list.length - 1} onClick={() => move(i, 1)} />}
                  <Button variant="ghost" size="sm" icon={g.isPublished ? EyeOff : Eye} aria-label={g.isPublished ? 'Unpublish' : 'Publish'} onClick={() => save.mutate({ id: g._id, body: { isPublished: !g.isPublished } })} />
                  <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit caption" onClick={() => setEditing({ ...g, categoryId: g.category?._id })} />
                  <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete" onClick={() => setRemoving(g)} />
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit photo"
        footer={<><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate({ id: editing._id, body: { caption: editing.caption, category: editing.categoryId } })}>Save</Button></>}>
        {editing && (
          <div className="stack">
            <img src={mediaUrl(editing.media.thumbUrl || editing.media.url)} alt="" style={{ borderRadius: 8, maxHeight: 220, objectFit: 'cover', width: '100%' }} />
            <Input label="Caption" maxLength={200} value={editing.caption || ''} onChange={(e) => setEditing((x) => ({ ...x, caption: e.target.value }))} />
            <Select label="Category" value={editing.categoryId} onChange={(e) => setEditing((x) => ({ ...x, categoryId: e.target.value }))} options={(cats.data?.data || []).map((c) => ({ value: c._id, label: c.name }))} />
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing._id)} loading={remove.isPending} title="Delete this photo?" message="The photo is removed from the website and storage." confirmLabel="Delete" />
      <Modal open={managingCats} onClose={() => setManagingCats(false)} title="Gallery categories" size="lg">
        <ContentManager resource="/gallery/categories" title="Categories" singular="Category" publishable={false} reorderable searchable={false} defaultSort="order"
          fields={[{ name: 'name', label: 'Name', required: true }]}
          columns={[{ key: 'name', header: 'Category', render: (c) => <span className="cell-title">{c.name}</span> }]} />
      </Modal>
    </>
  );
}
