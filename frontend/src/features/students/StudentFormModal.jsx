import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea, Checkbox } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { ImageUpload } from '../../components/portal/ImageUpload';
import { post, patch } from '../../services/api';
import { useApiMutation } from '../../hooks/useApi';
import { useBatchOptions, useProgramOptions, toOptions } from '../shared/options';
import { STUDENT_STATUSES, PLAYING_ROLES, BOWLING_STYLES } from '../../utils/constants';
import { titleCase, toInputDate } from '../../utils/format';
import { compact } from '../../utils/validation';

const opt = (list) => list.map((v) => ({ value: v, label: titleCase(v) }));

function defaults(s, prefill) {
  return {
    firstName: s?.firstName || prefill?.firstName || '',
    lastName: s?.lastName || prefill?.lastName || '',
    dateOfBirth: toInputDate(s?.dateOfBirth || prefill?.dateOfBirth),
    gender: s?.gender || 'undisclosed',
    phone: s?.phone || '',
    email: s?.email || prefill?.email || '',
    address: s?.address || '',
    guardianName: s?.guardian?.name || prefill?.guardianName || '',
    guardianPhone: s?.guardian?.phone || prefill?.phone || '',
    guardianRelation: s?.guardian?.relation || '',
    emergencyName: s?.emergencyContact?.name || '',
    emergencyPhone: s?.emergencyContact?.phone || '',
    emergencyRelation: s?.emergencyContact?.relation || '',
    playingRole: s?.playingRole || '',
    battingStyle: s?.battingStyle || '',
    bowlingStyle: s?.bowlingStyle || '',
    program: s?.program?._id || s?.program || prefill?.program || '',
    status: s?.status || 'active',
    enrollmentDate: toInputDate(s?.enrollmentDate || new Date()),
    medicalNotes: s?.medicalNotes || '',
    notes: s?.notes || prefill?.notes || '',
    photo: s?.photo?.url ? s.photo : null,
    batch: '',
    createLogin: false,
    username: '',
  };
}

/** Create or edit a student. prefill: values from a converted enquiry. */
function StudentFormModalForm({ open, student, prefill, onClose, onSaved }) {
  const isEdit = Boolean(student?._id);
  const programs = useProgramOptions();
  const batches = useBatchOptions(!isEdit);
  const [serverErrors, setServerErrors] = useState(null);
  const { register, handleSubmit, control, watch, formState: { errors } } = useForm({ defaultValues: defaults(student, prefill) });
  const createLogin = watch('createLogin');

  const save = useApiMutation((body) => (isEdit ? patch(`/students/${student._id}`, body) : post('/students', body)), {
    invalidate: ['/students', '/batches', '/reports', '/enquiries'],
    success: isEdit ? 'Student updated' : 'Student created',
    onSuccess: (data) => onSaved?.(data),
    onError: (err) => setServerErrors(err.details),
  });

  const onSubmit = (v) => {
    const contact = (name, phone, relation) => (name || phone ? compact({ name, phone, relation }) : undefined);
    const body = compact({
      firstName: v.firstName, lastName: v.lastName, dateOfBirth: v.dateOfBirth || (isEdit ? null : undefined), gender: v.gender, phone: v.phone, email: v.email, address: v.address,
      guardian: contact(v.guardianName, v.guardianPhone, v.guardianRelation), emergencyContact: contact(v.emergencyName, v.emergencyPhone, v.emergencyRelation),
      playingRole: v.playingRole || (isEdit ? null : undefined), battingStyle: v.battingStyle || (isEdit ? null : undefined), bowlingStyle: v.bowlingStyle || (isEdit ? null : undefined),
      program: v.program || (isEdit ? null : undefined), status: v.status, enrollmentDate: v.enrollmentDate, medicalNotes: v.medicalNotes, notes: v.notes, photo: v.photo,
    });
    if (!isEdit) {
      if (v.batch) body.batch = v.batch;
      if (v.createLogin && v.username) body.createLogin = { username: v.username.trim().toLowerCase() };
      if (prefill?.enquiry) body.enquiry = prefill.enquiry;
    }
    save.mutate(body);
  };

  const err = (name) => errors[name]?.message || serverErrors?.find((d) => d.path.startsWith(name))?.message;
  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit ${student.firstName}` : 'Add student'} size="xl">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverErrors && <p className="field__error" role="alert" style={{ marginBottom: 12 }}>{serverErrors.map((d) => `${d.path}: ${d.message}`).join(' · ')}</p>}
        <fieldset className="form-section">
          <legend>Personal details</legend>
          <div className="form-grid">
            <Input label="First name" required error={err('firstName')} {...register('firstName', { required: 'First name is required' })} />
            <Input label="Last name" {...register('lastName')} />
            <Input label="Date of birth" type="date" max={toInputDate(new Date())} {...register('dateOfBirth')} />
            <Select label="Gender" options={opt(['male', 'female', 'other', 'undisclosed'])} {...register('gender')} />
            <Input label="Student phone" type="tel" hint="Optional" error={err('phone')} {...register('phone')} />
            <Input label="Student email" type="email" hint="Optional" error={err('email')} {...register('email')} />
            <Textarea className="span-2" label="Address" rows={2} hint="Visible to administrators only" {...register('address')} />
            <div className="span-2"><Controller control={control} name="photo" render={({ field }) => <ImageUpload label="Photo" folder="students" value={field.value} onChange={field.onChange} />} /></div>
          </div>
        </fieldset>
        <fieldset className="form-section">
          <legend>Parent / guardian & emergency contact</legend>
          <div className="form-grid">
            <Input label="Guardian name" {...register('guardianName')} />
            <Input label="Guardian phone" type="tel" error={err('guardian')} {...register('guardianPhone')} />
            <Input label="Relation" placeholder="e.g. Father, Mother" {...register('guardianRelation')} />
            <div />
            <Input label="Emergency contact name" hint="If different from guardian" {...register('emergencyName')} />
            <Input label="Emergency phone" type="tel" error={err('emergencyContact')} {...register('emergencyPhone')} />
            <Textarea className="span-2" label="Medical notes" rows={2} hint="Allergies or conditions coaches should know about. Visible to the student's coaches." {...register('medicalNotes')} />
          </div>
        </fieldset>
        <fieldset className="form-section">
          <legend>Cricket & enrollment</legend>
          <div className="form-grid">
            <Select label="Playing role" placeholder="—" options={opt(PLAYING_ROLES)} {...register('playingRole')} />
            <Select label="Batting style" placeholder="—" options={[{ value: 'right', label: 'Right-handed' }, { value: 'left', label: 'Left-handed' }]} {...register('battingStyle')} />
            <Select label="Bowling style" placeholder="—" options={opt(BOWLING_STYLES)} {...register('bowlingStyle')} />
            <Select label="Program" placeholder="—" options={toOptions(programs.data, (p) => p.title)} {...register('program')} />
            <Select label="Status" options={opt(STUDENT_STATUSES)} hint={isEdit ? 'Inactive/left students lose portal access' : undefined} {...register('status')} />
            <Input label="Enrollment date" type="date" {...register('enrollmentDate')} />
            {!isEdit && <Select label="Assign to batch" placeholder="Assign later" options={toOptions(batches.data)} {...register('batch')} />}
            <Textarea className="span-2" label="Internal notes" rows={2} hint="Visible to administrators only" {...register('notes')} />
          </div>
        </fieldset>
        {!isEdit && (
          <fieldset className="form-section">
            <legend>Portal access</legend>
            <Checkbox label="Create a portal login for this student / parent" {...register('createLogin')} />
            {createLogin && (
              <div className="form-grid" style={{ marginTop: 12 }}>
                <Input label="Username" required hint="3–40 lowercase letters, numbers, dot, dash or underscore" error={err('createLogin') || errors.username?.message} {...register('username', { validate: (v) => !createLogin || /^[a-z0-9._-]{3,40}$/i.test(v) || 'Enter a valid username' })} />
              </div>
            )}
          </fieldset>
        )}
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{isEdit ? 'Save changes' : 'Create student'}</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mounted only while open so every opening starts from fresh form state. */
export function StudentFormModal(props) {
  return props.open ? <StudentFormModalForm {...props} /> : null;
}
