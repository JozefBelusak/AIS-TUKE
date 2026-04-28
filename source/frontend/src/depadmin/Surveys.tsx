import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';

type ManagedSurvey = {
  id: string;
  title: string;
  description?: string | null;
  createdAt: string;
  closesAt?: string | null;
  _count?: { submissions: number; questions: number };
};

type QuestionDraft = {
  id: string;
  prompt: string;
  type: 'rating' | 'yes_no' | 'choice' | 'multi' | 'text';
  required: boolean;
  min: number;
  max: number;
  options: string[];
};

const createQuestion = (type: QuestionDraft['type']): QuestionDraft => ({
  id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2),
  prompt: '',
  type,
  required: true,
  min: 1,
  max: 5,
  options: ['Možnosť 1', 'Možnosť 2'],
});

export default function DepAdminSurveys() {
  const qc = useQueryClient();
  const surveysQ = useQuery<ManagedSurvey[]>({
    queryKey: ['surveys-manage'],
    queryFn: async () => (await api.get('/surveys/manage')).data,
  });

  const [form, setForm] = useState({ title: '', description: '', closesAt: '' });
  const [questions, setQuestions] = useState<QuestionDraft[]>([createQuestion('rating')]);
  const createM = useMutation({
    mutationFn: async () =>
      (
        await api.post('/surveys', {
          ...form,
          closesAt: form.closesAt || null,
          questions: questions.map((q) => ({
            prompt: q.prompt,
            type: q.type,
            required: q.required,
            min: q.type === 'rating' ? q.min : undefined,
            max: q.type === 'rating' ? q.max : undefined,
            options: q.type === 'choice' || q.type === 'multi' ? q.options : undefined,
          })),
        })
      ).data,
    onSuccess: () => {
      pushToast('Anketa vytvorená.', 'success');
      setForm({ title: '', description: '', closesAt: '' });
      setQuestions([createQuestion('rating')]);
      qc.invalidateQueries({ queryKey: ['surveys-manage'] });
    },
  });

  type ExportPayload = {
    title: string;
    questions: { id: string; prompt: string; type: string }[];
    rows: Array<{
      studentName: string;
      email: string;
      submittedAt: string;
      comment?: string;
      answers: Record<string, any>;
    }>;
  };
  const exportM = useMutation({
    mutationFn: async (surveyId: string) => (await api.get<ExportPayload>(`/surveys/${surveyId}/responses`)).data,
    onSuccess: (data) => {
      const strip = (val: any) => {
        if (val == null) return '';
        try {
          return String(val)
            .normalize('NFD')
            .replace(/\p{Diacritic}+/gu, '')
            .replace(/[^\x20-\x7E]/g, '');
        } catch {
          return String(val);
        }
      };
      const headers = ['Meno', 'E-mail', 'Odoslane', 'Poznamka', ...data.questions.map((q) => strip(q.prompt))];
      const rows = data.rows.map((row) => {
        const base = [
          strip(row.studentName || ''),
          strip(row.email || ''),
          strip(new Date(row.submittedAt).toLocaleString()),
          strip(row.comment ?? ''),
        ];
        const ans = data.questions.map((q) => {
          const value = row.answers?.[q.id];
          if (Array.isArray(value)) return strip(value.join('; '));
          if (typeof value === 'boolean') return value ? 'Ano' : 'Nie';
          return strip(value ?? '');
        });
        return [...base, ...ans];
      });
      const csv = [headers, ...rows]
        .map((cols) =>
          cols
            .map((col) => {
              const val = col == null ? '' : String(col);
              if (/[",\n;]/.test(val)) {
                return `"${val.replace(/"/g, '""')}"`;
              }
              return val;
            })
            .join(','),
        )
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${data.title.replace(/\s+/g, '_')}-odpovede.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      pushToast('Export pripravený.', 'success');
    },
    onError: (e: any) => pushToast('❌ ' + (e?.response?.data?.message || e?.message), 'error'),
  });

  const canPublish =
    form.title.trim().length > 0 &&
    questions.length > 0 &&
    questions.every((q) => q.prompt.trim().length > 0 && (!['choice', 'multi'].includes(q.type) || q.options.filter((o) => o.trim()).length >= 2));

  return (
    <div className="stack">
      <h1>Ankety – správa</h1>

      <Card>
        <div className="stack" style={{ gap: 12 }}>
          <div className="title">Nová anketa</div>
          <label className="stack small-gap">
            <span className="muted small">Názov</span>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm((curr) => ({ ...curr, title: e.target.value }))}
            />
          </label>
          <label className="stack small-gap">
            <span className="muted small">Popis</span>
            <textarea
              className="input"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((curr) => ({ ...curr, description: e.target.value }))}
            />
          </label>
          <label className="stack small-gap">
            <span className="muted small">Otvorené do (voliteľné)</span>
            <input
              className="input"
              type="date"
              value={form.closesAt}
              onChange={(e) => setForm((curr) => ({ ...curr, closesAt: e.target.value }))}
            />
          </label>
          <div className="stack">
            <div className="row gap wrap">
              <span className="muted small">Otázky</span>
              <div className="row gap wrap">
                {(['rating', 'yes_no', 'choice', 'multi', 'text'] as QuestionDraft['type'][]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="btn ghost tiny"
                    onClick={() => setQuestions((curr) => [...curr, createQuestion(type)])}
                  >
                    + {type === 'rating' ? 'Hodnotenie' : type === 'yes_no' ? 'Áno/Nie' : type === 'choice' ? 'Výber' : type === 'multi' ? 'Viac možností' : 'Text'}
                  </button>
                ))}
              </div>
            </div>
            <div className="stack" style={{ gap: 12 }}>
              {questions.map((question, idx) => (
                <Card key={question.id}>
                  <div className="stack" style={{ gap: 8 }}>
                    <div className="row between">
                      <div className="muted small">Otázka #{idx + 1}</div>
                      <div className="row gap">
                        <label className="checkbox-line">
                          <input
                            type="checkbox"
                            checked={question.required}
                            onChange={(e) =>
                              setQuestions((curr) =>
                                curr.map((q) => (q.id === question.id ? { ...q, required: e.target.checked } : q)),
                              )
                            }
                          />
                          <span>Povinná</span>
                        </label>
                        {questions.length > 1 ? (
                          <button
                            className="btn ghost tiny"
                            type="button"
                            onClick={() => setQuestions((curr) => curr.filter((q) => q.id !== question.id))}
                          >
                            Odstrániť
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <select
                      className="input"
                      value={question.type}
                      onChange={(e) =>
                        setQuestions((curr) =>
                          curr.map((q) => (q.id === question.id ? { ...q, type: e.target.value as QuestionDraft['type'] } : q)),
                        )
                      }
                    >
                      <option value="rating">Hodnotenie (škála)</option>
                      <option value="yes_no">Áno / Nie</option>
                      <option value="choice">Výber jednej možnosti</option>
                      <option value="multi">Výber viacerých možností</option>
                      <option value="text">Otvorená otázka</option>
                    </select>
                    <input
                      className="input"
                      placeholder="Text otázky"
                      value={question.prompt}
                      onChange={(e) =>
                        setQuestions((curr) => curr.map((q) => (q.id === question.id ? { ...q, prompt: e.target.value } : q)))
                      }
                    />
                    {question.type === 'rating' ? (
                      <div className="row gap">
                        <label className="stack small-gap">
                          <span className="muted tiny">Min</span>
                          <input
                            type="number"
                            className="input"
                            value={question.min}
                            onChange={(e) =>
                              setQuestions((curr) =>
                                curr.map((q) => (q.id === question.id ? { ...q, min: Number(e.target.value) } : q)),
                              )
                            }
                          />
                        </label>
                        <label className="stack small-gap">
                          <span className="muted tiny">Max</span>
                          <input
                            type="number"
                            className="input"
                            value={question.max}
                            onChange={(e) =>
                              setQuestions((curr) =>
                                curr.map((q) => (q.id === question.id ? { ...q, max: Number(e.target.value) } : q)),
                              )
                            }
                          />
                        </label>
                      </div>
                    ) : null}
                    {question.type === 'choice' || question.type === 'multi' ? (
                      <textarea
                        className="input"
                        rows={question.options.length}
                        value={question.options.join('\n')}
                        onChange={(e) =>
                          setQuestions((curr) =>
                            curr.map((q) =>
                              q.id === question.id ? { ...q, options: e.target.value.split('\n') } : q,
                            ),
                          )
                        }
                        placeholder="Každá možnosť na samostatnom riadku"
                      />
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          </div>
          <button
            className="btn"
            onClick={() => createM.mutate()}
            disabled={createM.isPending || !canPublish}
          >
            {createM.isPending ? 'Ukladám…' : 'Publikovať anketu'}
          </button>
        </div>
      </Card>

      <Card>
        <div className="title">Publikované ankety</div>
        <DataState loading={surveysQ.isLoading} error={surveysQ.error as any} empty={(surveysQ.data ?? []).length === 0}>
          <div className="stack" style={{ gap: 12 }}>
            {(surveysQ.data ?? []).map((survey) => (
              <Card key={survey.id}>
                <div className="row between">
                  <div className="stack" style={{ gap: 4 }}>
                    <div className="title small">{survey.title}</div>
                    {survey.description ? <div className="muted small">{survey.description}</div> : null}
                    <div className="muted tiny">
                      Od {new Date(survey.createdAt).toLocaleDateString()}
                      {survey.closesAt ? ` · do ${new Date(survey.closesAt).toLocaleDateString()}` : ''}
                    </div>
                  </div>
                  <div className="stack" style={{ alignItems: 'flex-end', gap: 6 }}>
                    <div className="chip warn">{survey._count?.submissions ?? 0} odpovedí</div>
                    <div className="muted tiny">{survey._count?.questions ?? 0} otázok</div>
                    <button
                      className="btn ghost tiny"
                      onClick={() => exportM.mutate(survey.id)}
                      disabled={exportM.isPending}
                    >
                      {exportM.isPending ? 'Exportujem…' : 'Export CSV'}
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </DataState>
      </Card>
    </div>
  );
}
