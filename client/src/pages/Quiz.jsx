import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { Msg } from '../components/Common';

export function Quiz() {
  const { id } = useParams();
  const [d, setD] = useState(null); const [ans, setAns] = useState({}); const [res, setRes] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get(`/quizzes/${id}`).then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, [id]);
  if (err && !d) return <Msg error={err} />;
  if (!d) return <p className="muted">Loading…</p>;
  const qs = d.quiz.questions;
  const submit = async () => {
    setErr('');
    if (qs.some((_, i) => ans[i] === undefined)) return setErr('Answer every question before submitting');
    try { const r = await api.post(`/quizzes/${id}/attempt`, { answers: qs.map((_, i) => ans[i]) }); setRes(r.data); window.scrollTo(0, 0); } catch (e) { setErr(errMsg(e)); }
  };
  if (res) return (
    <div className="stack">
      <div className="card"><h1>{res.attempt.score}%</h1><p>{res.attempt.correct} of {res.attempt.total} correct · pass mark {res.passMark}% · <strong>{res.attempt.passed ? 'Passed 🎉' : 'Not passed yet'}</strong></p>
        <div className="row"><button className="btn" onClick={() => { setRes(null); setAns({}); }}>Try again</button><Link className="btn ghost" style={{ color: 'var(--ink)' }} to={`/learn/${d.quiz.courseId}`}>Back to course</Link></div></div>
      {res.results.map((r, i) => (<div className="card" key={i}><h3>{i + 1}. {r.question}</h3>
        {r.options.map((o, j) => <div key={j} className={`opt ${j === r.correctIndex ? 'good' : j === r.selected ? 'bad' : ''}`}>{o}{j === r.correctIndex && ' ✓'}{j === r.selected && j !== r.correctIndex && ' (your answer)'}</div>)}</div>))}
    </div>);
  return (
    <div className="stack">
      <h1>{d.quiz.title}</h1>
      {d.attempts.length > 0 && <p className="muted">Previous attempts: {d.attempts.map((a) => `${a.score}%`).join(', ')}</p>}
      {qs.map((q, i) => (<div className="card" key={q._id}><h3>{i + 1}. {q.question}</h3>
        {q.options.map((o, j) => <label className="opt" key={j}><input type="radio" name={`q${i}`} checked={ans[i] === j} onChange={() => setAns({ ...ans, [i]: j })} />{o}</label>)}</div>))}
      <Msg error={err} /><button className="btn" onClick={submit}>Submit quiz</button>
    </div>
  );
}