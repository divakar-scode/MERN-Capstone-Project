import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { Msg } from './Common';

const QUICK = [['summarize', 'Summarize lesson'], ['explain', 'Explain simply'], ['practice', 'Practice questions'], ['analogy', 'Give an analogy'], ['next', 'What next?']];

export default function AiChat({ courseId, lessonId }) {
  const [msgs, setMsgs] = useState([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState(null); const [err, setErr] = useState(''); const end = useRef();
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

  const send = async (message, mode = 'chat') => {
    if (!message.trim() || busy) return;
    setErr(''); setBusy(true); setMsgs((m) => [...m, { role: 'user', message }]); setText('');
    try {
      const r = await api.post('/ai/chat', { message, mode, courseId, lessonId, sessionId });
      setSessionId(r.data.sessionId); setMsgs((m) => [...m, { role: 'assistant', message: r.data.reply }]);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="card chat">
      <div className="row" style={{ marginBottom: 8 }}>
        {QUICK.map(([mode, label]) => <button key={mode} className="btn sm ghost" disabled={busy} style={{ color: 'var(--brand)' }}
          onClick={() => send({ summarize: 'Summarize this lesson.', explain: 'Explain this lesson in beginner-friendly language.', practice: 'Give me practice questions on this lesson.', analogy: 'Give me an analogy for this topic.', next: 'What should I study next?' }[mode], mode)}>{label}</button>)}
      </div>
      <div className="msgs">
        {!msgs.length && <p className="muted">Ask anything about this course. The assistant knows your course outline, current lesson and progress.</p>}
        {msgs.map((m, i) => <div key={i} className={`bub ${m.role}`}>{m.message}</div>)}
        {busy && <div className="bub assistant muted">Thinking…</div>}<div ref={end} />
      </div>
      <Msg error={err} />
      <form className="row" style={{ flexWrap: 'nowrap', marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input placeholder="Ask a question…" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
        <button className="btn" disabled={busy}>Send</button>
      </form>
    </div>
  );
}

export function AssistantPage() {
  const { courseId } = useParams();
  return <><h1>AI Learning Assistant</h1><AiChat courseId={courseId} /></>;
}
