import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { patch } from '../../services/api';
import { Input, Textarea } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { ImageUpload } from '../../components/portal/ImageUpload';

function Section({ title, children, hint }) {
  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <header className="card__header"><div><h2 className="card__title">{title}</h2>{hint && <p className="cell-sub" style={{ margin: 0 }}>{hint}</p>}</div></header>
      <div className="card__body"><div className="form-grid">{children}</div></div>
    </section>
  );
}

export function SiteSettingsForm() {
  const q = useApiQuery('/settings');
  const [error, setError] = useState('');
  const { register, control, handleSubmit, reset } = useForm();
  const stats = useFieldArray({ control, name: 'stats' });
  const levels = useFieldArray({ control, name: 'trainingLevels' });
  useEffect(() => { if (q.data) reset(q.data.data); }, [q.data, reset]);
  const save = useApiMutation((body) => patch('/settings', body), { invalidate: ['/settings', '/public'], success: 'Website content saved', onError: (e) => setError(e.details?.map((d) => `${d.path}: ${d.message}`).join(' · ') || e.message) });

  if (q.isLoading) return <PageLoader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const submit = (v) => {
    setError('');
    const { _id, createdAt, updatedAt, __v, ...body } = v; // eslint-disable-line no-unused-vars
    body.stats = (v.stats || []).filter((s) => s.label && s.value);
    body.trainingLevels = (v.trainingLevels || []).filter((s) => s.title && s.description);
    save.mutate(body);
  };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
      <Section title="Homepage hero">
        <Input className="span-2" label="Headline" {...register('hero.title')} />
        <Textarea className="span-2" label="Supporting text" rows={2} {...register('hero.subtitle')} />
        <div className="span-2"><Controller control={control} name="hero.image" render={({ field }) => <ImageUpload label="Hero image (portrait works best)" folder="site" value={field.value} onChange={field.onChange} />} /></div>
        <Input className="span-2" label="Tagline" {...register('tagline')} />
      </Section>
      <Section title="Homepage hero video" hint="Leave blank to use the built-in montage of academy photos. Use site paths (/media/…) or https URLs to MP4 files; keep files small (about 3 MB desktop, 1.5 MB mobile).">
        <Input label="Desktop video (16:9 MP4)" placeholder="/media/video/hero-desktop.mp4" {...register('hero.video.desktopUrl')} />
        <Input label="Mobile video (9:16 MP4)" placeholder="/media/video/hero-mobile.mp4" {...register('hero.video.mobileUrl')} />
        <Input label="Desktop poster image" placeholder="/media/video/hero-poster-desktop.webp" {...register('hero.video.posterUrl')} />
        <Input label="Mobile poster image" placeholder="/media/video/hero-poster-mobile.webp" {...register('hero.video.mobilePosterUrl')} />
      </Section>
      <Section title="About the academy">
        <Textarea className="span-2" label="Introduction" rows={4} {...register('about.intro')} />
        <Textarea label="Vision" rows={3} {...register('about.vision')} />
        <Textarea label="Mission" rows={3} {...register('about.mission')} />
        <Textarea label="Coaching philosophy" rows={3} {...register('about.philosophy')} />
        <Textarea label="Training methodology" rows={3} {...register('about.methodology')} />
      </Section>
      <Section title="Head coach & mentor">
        <Input label="Name" {...register('mentor.name')} />
        <Input label="Designation" {...register('mentor.designation')} />
        <Textarea className="span-2" label="Message" rows={4} {...register('mentor.message')} />
        <div className="span-2"><Controller control={control} name="mentor.photo" render={({ field }) => <ImageUpload label="Photo" folder="coaches" value={field.value} onChange={field.onChange} />} /></div>
      </Section>
      <Section title="Contact & location" hint="Only enter a map or address that the academy has verified.">
        <Input label="Phone" {...register('contact.phone')} />
        <Input label="Email" type="email" {...register('contact.email')} />
        <Input label="WhatsApp number" hint="Optional" {...register('contact.whatsapp')} />
        <Input label="Location label" {...register('contact.mapLabel')} />
        <Textarea className="span-2" label="Address" rows={2} {...register('contact.address')} />
        <Input className="span-2" label="Google Maps embed URL" hint="Starts with https://www.google.com/maps/embed" {...register('contact.mapEmbedUrl')} />
      </Section>
      <Section title="Social media" hint="Leave blank to hide a network.">
        <Input label="Instagram URL" {...register('social.instagram')} />
        <Input label="YouTube URL" {...register('social.youtube')} />
        <Input label="Facebook URL" {...register('social.facebook')} />
      </Section>
      <Section title="Academy statistics" hint="Shown on the website only when filled in. Enter verified numbers only.">
        {stats.fields.map((f, i) => (
          <div key={f.id} className="row span-2" style={{ flexWrap: 'nowrap' }}>
            <input className="input" placeholder="Value (e.g. 200+)" aria-label="Statistic value" {...register(`stats.${i}.value`)} style={{ maxWidth: 160 }} />
            <input className="input" placeholder="Label (e.g. Players trained)" aria-label="Statistic label" {...register(`stats.${i}.label`)} />
            <Button variant="ghost" size="sm" icon={X} aria-label="Remove statistic" onClick={() => stats.remove(i)} />
          </div>
        ))}
        <div className="span-2"><Button variant="outline" size="sm" icon={Plus} disabled={stats.fields.length >= 6} onClick={() => stats.append({ value: '', label: '' })}>Add statistic</Button></div>
      </Section>
      <Section title="Training levels" hint="Shown on the About and Programs pages and offered in the registration form.">
        {levels.fields.map((f, i) => (
          <div key={f.id} className="row span-2" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <input className="input" placeholder="Title" aria-label="Level title" {...register(`trainingLevels.${i}.title`)} style={{ maxWidth: 220 }} />
            <input className="input" placeholder="Description" aria-label="Level description" {...register(`trainingLevels.${i}.description`)} />
            <Button variant="ghost" size="sm" icon={X} aria-label="Remove level" onClick={() => levels.remove(i)} />
          </div>
        ))}
        <div className="span-2"><Button variant="outline" size="sm" icon={Plus} onClick={() => levels.append({ title: '', description: '' })}>Add level</Button></div>
      </Section>
      <Section title="Footer">
        <Input className="span-2" label="Credit line" {...register('footerCredit')} />
      </Section>
      <div className="sticky-actions card">
        <span className="cell-sub">Changes appear on the public website immediately after saving.</span>
        <Button type="submit" loading={save.isPending}>Save website content</Button>
      </div>
    </form>
  );
}
