import { useQuery } from '@tanstack/react-query';
import Card from '../components/Card';
import { mockMe, mockMyCourses } from '../lib/mock';

export default function StudyPage(){
  const me = mockMe();
  const q = useQuery({ queryKey:['my-courses'], queryFn: async()=>mockMyCourses() });

  return (
    <div className="stack">
      <h1>Štúdium</h1>
      <Card>
        <div className="row gap">
          <div className="pill">{me.program}</div>
          <div className="pill">Kredity: {me.creditsEarned}</div>
        </div>
      </Card>
      <Card>
        <div className="title">Moje predmety</div>
        <div className="stack">
          {(q.data ?? []).map(c=>(
            <div key={c.code} className="row between">
              <div>
                <div className="title">{c.code} — {c.name}</div>
                <div className="muted small">{c.term} • {c.credits} kreditov • {c.teachers.join(', ')}</div>
              </div>
              <button className="btn ghost" onClick={()=>alert('(mock) Detail predmetu')}>Detail</button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
