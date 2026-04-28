import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, getOrMock } from '../lib/api';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { getActiveStudentId } from '../lib/session';
import { mockEnrollments } from '../lib/mock';
import { pushToast } from '../lib/toast';

export default function MyEnrollmentsPage() {
  const qc = useQueryClient();
  const studentId = getActiveStudentId();
  const enrollmentsOpenId = 'course-window-state';

  const termId = (typeof window !== 'undefined' && localStorage.getItem('ais.termId')) || '';
  const q = useQuery({
    queryKey: ['my-enrollments', studentId, termId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock(`/enrollments?studentId=${studentId}${termId ? `&termId=${termId}` : ''}`, () =>
        mockEnrollments(studentId!)
      ),
  });

  const unenroll = useMutation({
    mutationFn: async (enrollmentId: string) => api.delete(`/enrollments/${enrollmentId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-enrollments'] });
      qc.invalidateQueries({ queryKey: ['offerings'] });
      pushToast('Zápis bol odhlásený.', 'success');
    },
    onError: (e: any) => pushToast('❌ ' + (e?.response?.data?.message || e?.message || 'Chyba.'), 'error'),
  });

  const windowsQ = useQuery<{ windows: { courseEnrollmentOpen: boolean } }>({
    queryKey: ['study-overview-windows', termId],
    queryFn: async () => (await api.get('/study/enrollment/overview', { params: termId ? { termId } : {} })).data,
    retry: 0,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
  const courseOpen = windowsQ.data?.windows?.courseEnrollmentOpen ?? false;

  if (!studentId) return <p className="muted">Najprv sa prihlás v /login.</p>;

  const enrollments = q.data ?? [];
  const total = enrollments.length;

  return (
    <div className="stack">
      <h1>Moje zápisy</h1>

      <Card>
        <div className="row between wrap" style={{ gap: 12, alignItems: 'center' }}>
          <div>
            <strong>Aktuálny semester</strong>
            <p className="muted" style={{ margin: 0 }}>Zobrazené zápisy pre termín vybraný v hornej lište.</p>
          </div>
          <div className="chips" aria-live="polite">
            <div className="pill">{total} predmetov</div>
            <div className={`pill ${courseOpen ? 'green' : ''}`} id={enrollmentsOpenId}>
              {courseOpen ? 'Okno otvorené' : 'Okno zatvorené'}
            </div>
          </div>
        </div>
      </Card>

      {!courseOpen && (
        <div className="notice warn" role="status">
          Zápis do rozvrhu je momentálne uzavretý. Odhlásiť sa z predmetu bude možné po opätovnom otvorení okna.
        </div>
      )}

      <DataState loading={q.isLoading} error={q.error} empty={enrollments.length === 0}>
        {enrollments.map((enrollment: any) => (
          <Card key={enrollment.id}>
            <header>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>
                {enrollment.offering.course.code} · {enrollment.offering.course.name}{' '}
                {enrollment.offering.groupLabel ? `(${enrollment.offering.groupLabel})` : ''}
              </h3>
              <div className="muted" style={{ fontSize: '0.9rem' }}>
                Zapísaný {new Date(enrollment.createdAt).toLocaleString()}
              </div>
            </header>
            <div className="row between center wrap" style={{ gap: 12 }}>
              <div className="muted" style={{ fontSize: '0.9rem' }}>
                {enrollment.offering.slots?.length
                  ? `Cvičenie: ${enrollment.offering.slots[0].weekday} ${enrollment.offering.slots[0].startsAt}-${enrollment.offering.slots[0].endsAt}`
                  : 'Čas bude upresnený'}
              </div>
              <button
                className="btn danger"
                onClick={() => unenroll.mutate(enrollment.id)}
                disabled={unenroll.isPending || !courseOpen}
                title={!courseOpen ? 'Zápis do rozvrhu je uzavretý' : undefined}
                aria-describedby={!courseOpen ? enrollmentsOpenId : undefined}
              >
                {unenroll.isPending ? 'Odhlasujem…' : 'Odhlásiť'}
              </button>
            </div>
          </Card>
        ))}
      </DataState>
    </div>
  );
}
