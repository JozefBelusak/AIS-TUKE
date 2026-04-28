import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, getOrMock } from '../lib/api';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { getActiveStudentId } from '../lib/session';
import { mockEnrollments } from '../lib/mock';

export default function MyEnrollmentsPage() {
  const qc = useQueryClient();
  const studentId = getActiveStudentId();

  const q = useQuery({
    queryKey: ['my-enrollments', studentId],
    enabled: !!studentId,
    queryFn: () =>
      getOrMock(`/enrollments?studentId=${studentId}`, () =>
        mockEnrollments(studentId!)
      ),
  });

  const unenroll = useMutation({
    mutationFn: async (enrollmentId: string) => api.delete(`/enrollments/${enrollmentId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-enrollments'] });
      qc.invalidateQueries({ queryKey: ['offerings'] }); // ⟵ nech sa znovu ukáže v ponuke
    },
    onError: (e: any) => alert('❌ ' + (e?.response?.data?.message || e?.message || 'Chyba.')),
  });

  if (!studentId) return <p className="muted">Najprv sa prihlás v /login.</p>;

  return (
    <div className="stack">
      <h1>Moje zápisy</h1>
      <DataState loading={q.isLoading} error={q.error} empty={!q.data || q.data.length === 0}>
        {(q.data ?? []).map((e: any) => (
          <Card key={e.id}>
            <div className="row between">
              <div>
                <div className="title">
                  {e.offering.course.code} — {e.offering.course.name}{' '}
                  {e.offering.groupLabel ? `(${e.offering.groupLabel})` : ''}
                </div>
                <div className="muted small">
                  Zapísané: {new Date(e.createdAt).toLocaleString()}
                </div>
              </div>
              <button
                className="btn danger"
                onClick={() => unenroll.mutate(e.id)}
                disabled={unenroll.isPending}
              >
                {unenroll.isPending ? 'Odhlašujem…' : 'Odhlásiť'}
              </button>
            </div>
          </Card>
        ))}
      </DataState>
    </div>
  );
}
