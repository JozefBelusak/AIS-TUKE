import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import type { StudentProfileDetail } from '../lib/types';

export default function ProfilePage() {
  const qc = useQueryClient();
  const profileQ = useQuery<StudentProfileDetail>({
    queryKey: ['student-profile'],
    queryFn: async () => (await api.get('/students/profile')).data,
  });

  const [form, setForm] = useState<any>({});
  useEffect(() => {
    if (profileQ.data?.profile) {
      setForm(profileQ.data.profile);
    }
  }, [profileQ.data?.profile]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoError, setPhotoError] = useState<string>('');

  const validatePhone = (value?: string) => {
    if (!value) return true;
    const pattern = /^\+421\/\d{7,9}$/;
    return pattern.test(value.trim());
  };

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const mutation = useMutation({
    mutationFn: async (payload: any) => api.patch('/students/profile', payload),
    onSuccess: () => {
      pushToast('Profil upravený.', 'success');
      qc.invalidateQueries({ queryKey: ['student-profile'] });
      setErrors({});
    },
  });
  const uploadPhoto = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/students/profile/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      return res.data as { photoUrl: string };
    },
    onSuccess: (data) => {
      pushToast('Fotografia aktualizovaná.', 'success');
      setForm((curr: any) => ({ ...curr, photoUrl: data.photoUrl }));
      setPhotoError('');
    },
  });
  const baseApi = (api.defaults.baseURL || '').replace(/\/$/, '');

  const user = profileQ.data?.user || {};
  const phoneFormatHint = 'Formát: +421/907123456, +421/9912345678';
  const languages = [
    { value: 'sk', label: 'sk - slovenčina' },
    { value: 'en', label: 'en - english' },
  ];
  const phoneFields = [
    { key: 'phoneHome', label: 'Tel. číslo domov' },
    { key: 'phoneMobile', label: 'Tel. číslo mobil' },
    { key: 'phoneOther', label: 'Tel. číslo iné' },
  ] as const;

  const handlePhoneChange = (key: (typeof phoneFields)[number]['key'], value: string) => {
    setForm((curr: any) => ({ ...curr, [key]: value }));
    setErrors((curr) => ({ ...curr, [key]: value ? (validatePhone(value) ? '' : 'Nesprávny formát') : '' }));
  };

  const handleSubmit = () => {
    const nextErrors: Record<string, string> = {};
    phoneFields.forEach(({ key }) => {
      if (!validatePhone(form[key])) nextErrors[key] = 'Nesprávny formát';
    });
    if (form.emailPersonal && !/\S+@\S+\.\S+/.test(form.emailPersonal)) nextErrors.emailPersonal = 'Neplatný email';
    if (!form.mailingAddress) nextErrors.mailingAddress = 'Vyplň adresu';
    if (!form.mailingCity) nextErrors.mailingCity = 'Vyplň mesto';
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    mutation.mutate(form);
  };

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || '—';
  const effectivePhoto = photoPreview || (form.photoUrl ? `${baseApi}${form.photoUrl}` : '');

  const handlePhotoPick = (file?: File) => {
    if (!file) return;
    if (file.size > 500 * 1024) {
      setPhotoError('Maximálna veľkosť je 500 kB.');
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoError('Podporované sú JPG/PNG súbory.');
      return;
    }
    setPhotoError('');
    const preview = URL.createObjectURL(file);
    setPhotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });
    uploadPhoto.mutate(file);
  };

  return (
    <div className="stack">
      <h1>Osobný profil</h1>
      <DataState loading={profileQ.isLoading} error={profileQ.error as any} empty={!profileQ.data}>
        <div className="stack" style={{ gap: 20, maxWidth: 720 }}>
          <Card>
            <header>
              <h2 style={{ margin: 0, fontSize: '1rem' }}>Osobné údaje</h2>
              <p className="muted" style={{ marginBottom: 0 }}>Základné údaje spravuje študijné oddelenie.</p>
            </header>
            <div className="grid two">
              <div>
                <span className="muted" style={{ fontSize: '0.85rem' }}>Meno a priezvisko</span>
                <div style={{ fontWeight: 600 }}>{displayName}</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: '0.85rem' }}>AIS e-mail</span>
                <div>{user.email || '—'}</div>
              </div>
            </div>
          </Card>

          <Card>
            <header>
              <h2 style={{ margin: 0, fontSize: '1rem' }}>Kontaktné údaje</h2>
              <p className="muted" style={{ marginBottom: 0 }}>Vyplň telefónne čísla a sekundárny e-mail.</p>
            </header>
            <div className="grid two">
              {phoneFields.map(({ key, label }) => {
                const err = errors[key];
                return (
                  <div key={key}>
                    <label htmlFor={`profile-${key}`}>{label}</label>
                    <input
                      id={`profile-${key}`}
                      className={`input${err ? ' error' : ''}`}
                      placeholder="+421/..."
                      value={form[key] ?? ''}
                      onChange={(e) => handlePhoneChange(key, e.target.value)}
                      aria-invalid={!!err}
                      aria-describedby={`hint-${key}`}
                    />
                    <div
                      id={`hint-${key}`}
                      className={`field-hint${err ? ' error-text' : ''}`}
                    >
                      {err || phoneFormatHint}
                    </div>
                  </div>
                );
              })}
              <div>
                <label htmlFor="profile-email2">Email 2</label>
                <input
                  id="profile-email2"
                  className={`input${errors.emailPersonal ? ' error' : ''}`}
                  placeholder="napr. personal@example.com"
                  value={form.emailPersonal ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((curr: any) => ({ ...curr, emailPersonal: val }));
                    setErrors((curr) => ({
                      ...curr,
                      emailPersonal: !val || /\S+@\S+\.\S+/.test(val) ? '' : 'Neplatný email',
                    }));
                  }}
                  aria-invalid={!!errors.emailPersonal}
                />
                {errors.emailPersonal ? (
                  <div className="field-hint error-text">{errors.emailPersonal}</div>
                ) : null}
              </div>
            </div>
          </Card>

          <Card>
            <header>
              <h2 style={{ margin: 0, fontSize: '1rem' }}>Poštová adresa</h2>
              <p className="muted" style={{ marginBottom: 0 }}>Použije sa pri korešpondencii so školou.</p>
            </header>
            <div className="grid two">
              <div>
                <label htmlFor="profile-address">Ulica / Číslo</label>
                <input
                  id="profile-address"
                  className={`input${errors.mailingAddress ? ' error' : ''}`}
                  value={form.mailingAddress ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((curr: any) => ({ ...curr, mailingAddress: val }));
                    setErrors((curr) => ({ ...curr, mailingAddress: val ? '' : 'Vyplň adresu' }));
                  }}
                  aria-invalid={!!errors.mailingAddress}
                />
                {errors.mailingAddress ? (
                  <div className="field-hint error-text">{errors.mailingAddress}</div>
                ) : null}
              </div>
              <div>
                <label htmlFor="profile-city">PSČ / Obec</label>
                <input
                  id="profile-city"
                  className={`input${errors.mailingCity ? ' error' : ''}`}
                  value={form.mailingCity ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((curr: any) => ({ ...curr, mailingCity: val }));
                    setErrors((curr) => ({ ...curr, mailingCity: val ? '' : 'Vyplň mesto' }));
                  }}
                  aria-invalid={!!errors.mailingCity}
                />
                {errors.mailingCity ? (
                  <div className="field-hint error-text">{errors.mailingCity}</div>
                ) : null}
              </div>
            </div>
          </Card>

          <Card>
            <header>
              <h2 style={{ margin: 0, fontSize: '1rem' }}>Preferencie</h2>
              <p className="muted" style={{ marginBottom: 0 }}>Jazyk komunikácie a súhlasy.</p>
            </header>
            <div className="stack" style={{ gap: 12 }}>
              <div>
                <label htmlFor="profile-language">Jazyk</label>
                <select
                  id="profile-language"
                  className="input"
                  value={form.language ?? 'sk'}
                  onChange={(e) => setForm((curr: any) => ({ ...curr, language: e.target.value }))}
                >
                  {languages.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="stack small-gap">
                <div className="muted" style={{ fontSize: '0.85rem' }}>Fotografia: max 500 kB (jpeg/png).</div>
                <div className="row gap" style={{ alignItems: 'center' }}>
                  <div
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 12,
                      background: '#f0f3ff',
                      overflow: 'hidden',
                      border: '1px solid var(--line)',
                    }}
                  >
                    {effectivePhoto ? (
                      <img src={effectivePhoto} alt="Profil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div className="muted tiny" style={{ padding: 12 }}>
                        Bez fotografie
                      </div>
                    )}
                  </div>
                  <div className="stack small-gap">
                    <label className="btn ghost" style={{ cursor: 'pointer' }}>
                      <input
                        type="file"
                        accept="image/png, image/jpeg"
                        style={{ display: 'none' }}
                        onChange={(e) => handlePhotoPick(e.target.files?.[0])}
                      />
                      {uploadPhoto.isPending ? 'Nahrávam…' : 'Nahrať súbor'}
                    </label>
                    {photoError ? <div className="field-hint error-text">{photoError}</div> : null}
                  </div>
                </div>
              </div>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={form.consentData ?? true}
                  onChange={(e) => setForm((curr: any) => ({ ...curr, consentData: e.target.checked }))}
                />
                <span>Súhlas so spracovaním osobných údajov absolventa</span>
              </label>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={form.consentOffers ?? true}
                  onChange={(e) => setForm((curr: any) => ({ ...curr, consentOffers: e.target.checked }))}
                />
                <span>Súhlas so zasielaním firemných ponúk</span>
              </label>
            </div>
          </Card>

          <div className="row" style={{ justifyContent: 'flex-start' }}>
            <button className="btn strong" onClick={handleSubmit} disabled={mutation.isPending}>
              {mutation.isPending ? 'Ukladám…' : 'Uložiť zmeny'}
            </button>
          </div>
        </div>
      </DataState>
    </div>
  );
}
