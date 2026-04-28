import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '../components/Card';
import DataState from '../components/DataState';
import { api } from '../lib/api';
import { pushToast } from '../lib/toast';
import type { Survey, SurveyQuestion } from '../lib/types';

type AnswerValue = number | boolean | string | string[];
type Draft = { answers: Record<string, AnswerValue>; comment: string; errors?: Record<string, string> };
type DraftMap = Record<string, Draft>;

export default function SurveysPage() {
  const qc = useQueryClient();
  const surveysQ = useQuery<Survey[]>({
    queryKey: ['surveys'],
    queryFn: async () => (await api.get('/surveys')).data,
  });

  const [drafts, setDrafts] = useState<DraftMap>({});
  const respond = useMutation({
    mutationFn: async (payload: { id: string; answers: Array<{ questionId: string; value: AnswerValue }>; comment?: string }) =>
      (await api.post(`/surveys/${payload.id}/respond`, { answers: payload.answers, comment: payload.comment })).data,
    onSuccess: () => {
      pushToast('Odpoveď uložená.', 'success');
      qc.invalidateQueries({ queryKey: ['surveys'] });
    },
  });

  const ensureDraft = (survey: Survey) => {
    const existing = drafts[survey.id];
    if (existing) return existing;
    const answers: Record<string, AnswerValue> = {};
    Object.entries(survey.answers ?? {}).forEach(([key, value]) => {
      answers[key] = value as AnswerValue;
    });
    const draft: Draft = { answers, comment: survey.comment ?? '' };
    setDrafts((curr) => ({ ...curr, [survey.id]: draft }));
    return draft;
  };

  const updateAnswer = (surveyId: string, questionId: string, value: AnswerValue) => {
    setDrafts((curr) => {
      const prev = curr[surveyId] ?? { answers: {}, comment: '' };
      return {
        ...curr,
        [surveyId]: {
          ...prev,
          answers: { ...prev.answers, [questionId]: value },
          errors: { ...prev.errors, [questionId]: '' },
        },
      };
    });
  };

  const updateComment = (surveyId: string, value: string) => {
    setDrafts((curr) => {
      const prev = curr[surveyId] ?? { answers: {}, comment: '' };
      return { ...curr, [surveyId]: { ...prev, comment: value } };
    });
  };

  const toggleMultiValue = (surveyId: string, questionId: string, option: string, checked: boolean) => {
    setDrafts((curr) => {
      const prev = curr[surveyId] ?? { answers: {}, comment: '' };
      const existing = Array.isArray(prev.answers[questionId]) ? (prev.answers[questionId] as string[]) : [];
      const next = checked ? Array.from(new Set([...existing, option])) : existing.filter((val) => val !== option);
      return {
        ...curr,
        [surveyId]: { ...prev, answers: { ...prev.answers, [questionId]: next } },
      };
    });
  };

  const renderQuestionInput = (survey: Survey, question: SurveyQuestion, draft: Draft) => {
    const config = question.config ?? {};
    const value = draft.answers[question.id];
    switch (question.type) {
      case 'rating': {
        const min = typeof config.min === 'number' ? config.min : 1;
        const max = typeof config.max === 'number' ? config.max : 5;
        const options = Array.from({ length: max - min + 1 }, (_, idx) => idx + min);
        return (
          <div className="row gap wrap">
            {options.map((option) => (
              <button
                type="button"
                key={option}
                className={`chip selectable ${value === option ? 'selected' : ''}`}
                onClick={() => updateAnswer(survey.id, question.id, option)}
              >
                {option}
              </button>
            ))}
          </div>
        );
      }
      case 'yes_no': {
        return (
          <div className="row gap">
            {[
              { label: 'Áno', bool: true },
              { label: 'Nie', bool: false },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                className={`chip selectable ${value === option.bool ? 'selected' : ''}`}
                onClick={() => updateAnswer(survey.id, question.id, option.bool)}
              >
                {option.label}
              </button>
            ))}
          </div>
        );
      }
      case 'choice': {
        const options = config.options ?? [];
        return (
          <div className="stack small-gap">
            {options.map((option: string) => (
              <label key={option} className="radio-line">
                <input
                  type="radio"
                  checked={value === option}
                  onChange={() => updateAnswer(survey.id, question.id, option)}
                  name={`${survey.id}-${question.id}`}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );
      }
      case 'multi': {
        const options = config.options ?? [];
        const selected = Array.isArray(value) ? (value as string[]) : [];
        return (
          <div className="stack small-gap">
            {options.map((option: string) => (
              <label key={option} className="checkbox-line">
                <input
                  type="checkbox"
                  checked={selected.includes(option)}
                  onChange={(e) => toggleMultiValue(survey.id, question.id, option, e.target.checked)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );
      }
      case 'text':
      default:
        return (
          <textarea
            className="input"
            rows={3}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => updateAnswer(survey.id, question.id, e.target.value)}
          />
        );
    }
  };

  const renderValue = (question: SurveyQuestion, answers?: Record<string, AnswerValue>) => {
    if (!answers) return '—';
    const raw = answers[question.id];
    if (raw === undefined) return '—';
    if (Array.isArray(raw)) return raw.join(', ');
    if (typeof raw === 'boolean') return raw ? 'Áno' : 'Nie';
    return raw as string | number;
  };

  const handleSubmit = (survey: Survey) => {
    const draft = ensureDraft(survey);
    const errors: Record<string, string> = {};
    survey.questions.forEach((question) => {
      const value = draft.answers[question.id];
      const isEmpty =
        value === undefined ||
        value === '' ||
        (Array.isArray(value) && value.length === 0) ||
        value === null;
      if (question.required && isEmpty) {
        errors[question.id] = 'Vyplň odpoveď';
      }
    });
    if (Object.keys(errors).length) {
      setDrafts((curr) => ({ ...curr, [survey.id]: { ...draft, errors } }));
      return;
    }
    const answersPayload = Object.entries(draft.answers)
      .filter(([_, value]) => !(value === undefined || value === '' || (Array.isArray(value) && value.length === 0)))
      .map(([questionId, value]) => ({ questionId, value }));
    respond.mutate({ id: survey.id, answers: answersPayload, comment: draft.comment });
  };

  return (
    <div className="stack">
      <h1>Ankety</h1>
      <DataState loading={surveysQ.isLoading} error={surveysQ.error as any} empty={(surveysQ.data ?? []).length === 0}>
        <div className="stack" style={{ gap: 12 }}>
          {(surveysQ.data ?? []).map((survey) => {
            const draft = ensureDraft(survey);
            const submitted = !!survey.submittedAt;
            const hasRequired = survey.questions.some((q) => q.required);
            return (
              <Card key={survey.id}>
                <div className="row between" style={{ alignItems: 'flex-start' }}>
                  <div className="stack" style={{ gap: 6 }}>
                    <div className="title">{survey.title}</div>
                    {survey.description ? <div className="muted small">{survey.description}</div> : null}
                    <div className="muted tiny">
                      Publikované {new Date(survey.createdAt).toLocaleDateString()}
                      {survey.closesAt ? ` • Otvorené do ${new Date(survey.closesAt).toLocaleDateString()}` : ''}
                    </div>
                  </div>
                  <div className={`chip ${submitted ? 'success' : 'warn'}`}>
                    {submitted ? 'Odoslané' : `${survey.responseCount ?? 0} odpovedí`}
                  </div>
                </div>
                {hasRequired ? (
                  <div className="required-note" style={{ marginTop: 4 }}>
                    <span className="required-star">*</span>
                    Povinné otázky
                  </div>
                ) : null}

                {submitted ? (
                  <div className="stack" style={{ gap: 8, marginTop: 16 }}>
                    {survey.questions.map((question) => (
                      <div key={question.id} className="row between" style={{ alignItems: 'flex-start', gap: 8 }}>
                        <div className="muted small">{question.prompt}</div>
                        <div style={{ fontWeight: 600 }}>{renderValue(question, survey.answers)}</div>
                      </div>
                    ))}
                    {survey.comment ? <div className="muted small">Poznámka: {survey.comment}</div> : null}
                  </div>
                ) : (
                  <div className="stack" style={{ marginTop: 16, gap: 16 }}>
                    {survey.questions.map((question) => (
                      <div key={question.id} className="stack small-gap">
                        <div className="row gap" style={{ alignItems: 'baseline' }}>
                          <span className="muted small">
                            {question.prompt}
                            {question.required ? <span className="required-star">*</span> : null}
                          </span>
                        </div>
                        {renderQuestionInput(survey, question, draft)}
                        {draft.errors?.[question.id] ? (
                          <div className="field-hint error-text">{draft.errors[question.id]}</div>
                        ) : null}
                      </div>
                    ))}
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Poznámka (voliteľné)"
                      value={draft.comment}
                      onChange={(e) => updateComment(survey.id, e.target.value)}
                    />
                    <div className="row gap" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn" onClick={() => handleSubmit(survey)} disabled={respond.isPending}>
                        {respond.isPending ? 'Odosielam…' : 'Odoslať'}
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </DataState>
    </div>
  );
}
