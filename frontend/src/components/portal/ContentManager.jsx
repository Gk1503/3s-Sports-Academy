import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { del, patch, post, put } from '../../services/api';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { DataTable } from '../ui/DataTable';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Toolbar, SearchInput } from '../ui/misc';
import { Badge } from '../ui/Feedback';
import { FormBuilder } from './FormBuilder';

/**
 * Generic CRUD manager for CMS-style resources.
 * resource: API base path (e.g. '/programs'); fields: FormBuilder config; columns: DataTable columns.
 */
export function ContentManager({ resource, title, singular, fields, columns, reorderable, publishable = true, searchable = true, defaultSort, filters, extraParams, emptyMessage, canDelete = true }) {
  const [editing, setEditing] = useState(null); // null | {} (new) | item
  const [removing, setRemoving] = useState(null);
  const [serverErrors, setServerErrors] = useState(null);
  const [params, setParams] = useState({ page: 1, limit: reorderable ? 100 : 20, sort: defaultSort, q: '' });
  const query = useApiQuery(resource, { ...params, ...extraParams }, { keepPrevious: true });
  const items = query.data?.data || [];

  const save = useApiMutation((body) => (editing?._id ? patch(`${resource}/${editing._id}`, body) : post(resource, body)), {
    invalidate: [resource, '/public'],
    success: () => `${singular} ${editing?._id ? 'updated' : 'created'}`,
    onSuccess: () => { setEditing(null); setServerErrors(null); },
    onError: (err) => setServerErrors(err.details),
  });
  const remove = useApiMutation((id) => del(`${resource}/${id}`), { invalidate: [resource, '/public'], success: `${singular} deleted`, onSuccess: () => setRemoving(null) });
  const toggle = useApiMutation((item) => patch(`${resource}/${item._id}`, { isPublished: !item.isPublished }), { invalidate: [resource, '/public'], success: (d) => (d.isPublished ? 'Published' : 'Unpublished') });
  const reorder = useApiMutation((ids) => put(`${resource}/reorder`, { ids }), { invalidate: [resource, '/public'] });

  const move = (index, dir) => {
    const ids = items.map((i) => i._id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    reorder.mutate(ids);
  };

  const cols = [
    ...columns,
    ...(publishable ? [{ key: 'isPublished', header: 'Status', render: (r) => (r.isPublished ? <Badge tone="success">Published</Badge> : <Badge>Hidden</Badge>) }] : []),
    {
      key: 'actions', header: '', render: (r) => {
        const index = items.indexOf(r);
        return (
          <div className="inline-actions">
            {reorderable && (
              <>
                <Button variant="ghost" size="sm" icon={ArrowUp} aria-label="Move up" disabled={index === 0 || reorder.isPending} onClick={() => move(index, -1)} />
                <Button variant="ghost" size="sm" icon={ArrowDown} aria-label="Move down" disabled={index === items.length - 1 || reorder.isPending} onClick={() => move(index, 1)} />
              </>
            )}
            {publishable && <Button variant="ghost" size="sm" icon={r.isPublished ? EyeOff : Eye} aria-label={r.isPublished ? 'Unpublish' : 'Publish'} onClick={() => toggle.mutate(r)} />}
            <Button variant="ghost" size="sm" icon={Pencil} aria-label={`Edit ${singular}`} onClick={() => { setServerErrors(null); setEditing(r); }} />
            {canDelete && <Button variant="ghost" size="sm" icon={Trash2} aria-label={`Delete ${singular}`} onClick={() => setRemoving(r)} />}
          </div>
        );
      },
    },
  ];

  return (
    <div className="card">
      <Toolbar>
        {searchable && <SearchInput value={params.q} onChange={(q) => setParams((p) => ({ ...p, q, page: 1 }))} placeholder={`Search ${title.toLowerCase()}…`} />}
        {filters?.(params, (patchObj) => setParams((p) => ({ ...p, ...patchObj, page: 1 })))}
        <div className="toolbar__grow" />
        <Button icon={Plus} onClick={() => { setServerErrors(null); setEditing({}); }}>Add {singular.toLowerCase()}</Button>
      </Toolbar>
      <DataTable
        columns={cols}
        rows={items}
        query={query}
        meta={reorderable ? undefined : query.data?.meta}
        onPage={(page) => setParams((p) => ({ ...p, page }))}
        empty={{ title: `No ${title.toLowerCase()} yet`, message: emptyMessage, action: <Button size="sm" icon={Plus} onClick={() => setEditing({})}>Add {singular.toLowerCase()}</Button> }}
      />
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`} size="lg">
        {editing && <FormBuilder fields={fields} initial={editing} onSubmit={(body) => save.mutate(body)} submitting={save.isPending} onCancel={() => setEditing(null)} serverErrors={serverErrors} />}
      </Modal>
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => remove.mutate(removing._id)}
        loading={remove.isPending}
        title={`Delete ${singular.toLowerCase()}?`}
        message={`This permanently deletes "${removing?.title || removing?.name || removing?.caption || singular}". This cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
