import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/ui/misc';
import { ContentManager } from '../../components/portal/ContentManager';
import { mediaUrl } from '../../services/api';

export default function ProgramsAdminPage() {
  useDocumentTitle('Programs');
  return (
    <>
      <PageHeader title="Coaching Programs" subtitle="Programs shown on the website and used for enrollment" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Programs' }]} />
      <ContentManager
        resource="/programs"
        title="Programs"
        singular="Program"
        reorderable
        defaultSort="order"
        emptyMessage="Add the academy's coaching programs."
        fields={[
          { name: 'title', label: 'Title', required: true },
          { name: 'level', label: 'Suitable player level', hint: 'e.g. All levels, Beginner' },
          { name: 'summary', label: 'Short description', type: 'textarea', rows: 2, required: true },
          { name: 'description', label: 'Full description', type: 'textarea' },
          { name: 'objectives', label: 'Training objectives', type: 'list' },
          { name: 'skills', label: 'Key skills developed', type: 'list' },
          { name: 'image', label: 'Program image', type: 'image', folder: 'programs' },
          { name: 'isPublished', label: 'Show on website', type: 'checkbox', default: true },
        ]}
        columns={[
          { key: 'title', header: 'Program', render: (p) => <div className="row" style={{ flexWrap: 'nowrap' }}>{p.image?.url && <img src={mediaUrl(p.image.thumbUrl || p.image.url)} alt="" width="56" height="42" style={{ borderRadius: 6, objectFit: 'cover' }} />}<div><div className="cell-title">{p.title}</div><div className="cell-sub">{p.summary}</div></div></div> },
          { key: 'level', header: 'Level', render: (p) => p.level || '—' },
        ]}
      />
    </>
  );
}
