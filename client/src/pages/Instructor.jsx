import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { Msg } from '../components/Common';

export function InstructorDashboard() {
  const [courses, setCourses] = useState(null); const [students, setStudents] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/instructor/courses');
      setCourses(data.courses);
      setErr('');
    } catch (e) {
      setErr(errMsg(e));
      setCourses([]);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (c, status) => { try { await api.put(`/courses/${c._id}`, { status }); await load(); } catch (e) { setErr(errMsg(e)); } };
  const del = async (c) => {
    if (!confirm(`Delete "${c.title}" and all its data?`)) return;
    try { await api.delete(`/courses/${c._id}`); await load(); } catch (e) { setErr(errMsg(e)); }
  };
  const showStudents = async (c) => {
    try {
      const { data } = await api.get(`/instructor/enrollments/${c._id}`);
      setStudents({ title: c.title, list: data.enrollments });
      setErr('');
    } catch (e) { setErr(errMsg(e)); }
  };
  if (!courses) return <p className="muted">Loading…</p>;
  return (
    <section className="content-section instructor-dashboard">
      <header className="instructor-dashboard__header">
        <div>
          <span className="eyebrow">Course management</span>
          <h1>Instructor dashboard</h1>
          <p className="instructor-dashboard__intro">Manage your courses, students, and publishing status.</p>
        </div>
        <Link className="instructor-create" to="/instructor/courses/new"><span aria-hidden="true">+</span> New course</Link>
      </header>
      <Msg error={err} />
      {!courses.length && !err && <div className="instructor-empty"><h2>No courses yet</h2><p>Create a course to start teaching on AI-LMS.</p></div>}
      {courses.length > 0 && <div className="instructor-table-card">
        <div className="instructor-table-scroll">
          <table className="instructor-table">
            <thead><tr><th scope="col">Course</th><th scope="col">Status</th><th scope="col">Students</th><th scope="col">Actions</th></tr></thead>
            <tbody>{courses.map((c) => (
              <tr key={c._id}>
                <td>
                  <div className="instructor-course">
                    <span className="instructor-course__mark" aria-hidden="true">{c.title[0]}</span>
                    <span className="instructor-course__details">
                      <strong>{c.title}</strong>
                      <span>{c.category || 'General'} <span aria-hidden="true">·</span> {c.level}</span>
                    </span>
                  </div>
                </td>
                <td><span className={`instructor-status instructor-status--${c.status}`}>{c.status}</span></td>
                <td><span className="instructor-student-count">{c.enrollmentCount ?? 0}</span></td>
                <td>
                  <div className="instructor-actions">
                    <Link className="instructor-action instructor-action--primary" to={`/instructor/courses/${c._id}/content`}>Content</Link>
                    <Link className="instructor-action" to={`/instructor/courses/${c._id}/edit`}>Edit</Link>
                    <button className="instructor-action" onClick={() => showStudents(c)}>Students</button>
                    <button className="instructor-action instructor-action--publish" onClick={() => setStatus(c, c.status === 'published' ? 'draft' : 'published')}>{c.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                    <button className="instructor-action instructor-action--delete" onClick={() => del(c)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>}
      {students && <div className="card" style={{ marginTop: 20 }}><div className="row between"><h3>Students in {students.title}</h3><button className="btn sm ghost" style={{ color: 'var(--ink)' }} onClick={() => setStudents(null)}>Close</button></div>
        {students.list.length ? <table><thead><tr><th>Name</th><th>Email</th><th>Progress</th><th>Status</th></tr></thead><tbody>
          {students.list.map((s) => <tr key={s._id}><td>{s.student?.name}</td><td>{s.student?.email}</td><td>{s.percentage}%</td><td>{s.completionStatus}</td></tr>)}</tbody></table> : <p className="muted">No students enrolled yet.</p>}</div>}
    </section>
  );
}

export default InstructorDashboard;

export function CourseForm() {
  const { id } = useParams(); const nav = useNavigate();
  const [f, setF] = useState({ title: '', description: '', category: '', level: 'Beginner', price: 0, thumbnail: '' });
  const [cats, setCats] = useState([]); const [m, setM] = useState({});
  useEffect(() => {
    api.get('/categories').then((r) => setCats(r.data.categories));
    if (id) api.get(`/courses/${id}`).then((r) => { const c = r.data.course; setF({ title: c.title, description: c.description, category: c.category || '', level: c.level, price: c.price, thumbnail: c.thumbnail || '' }); });
  }, [id]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const upload = async (e) => {
    const file = e.target.files[0]; if (!file) return; const fd = new FormData(); fd.append('file', file); setM({ ok: 'Uploading…' });
    try { const r = await api.post('/upload', fd); setF((x) => ({ ...x, thumbnail: r.data.url })); setM({ ok: 'Thumbnail uploaded' }); } catch (x) { setM({ error: errMsg(x) }); }
  };
  const save = async (e) => {
    e.preventDefault();
    try { const body = { ...f, price: Number(f.price) || 0 };
      const r = id ? await api.put(`/courses/${id}`, body) : await api.post('/courses', body); nav(`/instructor/courses/${r.data.course._id}/content`); } catch (x) { setM({ error: errMsg(x) }); }
  };
  return (
    <form className="instructor-course-form" onSubmit={save}>
      <header className="instructor-course-form__header">
        <span className="eyebrow">Course details</span>
        <h1>{id ? 'Edit course' : 'Create course'}</h1>
        <p>Set up the details students will see when they discover your course.</p>
      </header>
      <Msg {...m} />
      <div className="instructor-course-form__field">
        <label htmlFor="course-title">Title</label>
        <input id="course-title" required value={f.title} onChange={set('title')} placeholder="e.g. Introduction to web development" />
      </div>
      <div className="instructor-course-form__field">
        <label htmlFor="course-description">Description</label>
        <textarea id="course-description" required value={f.description} onChange={set('description')} placeholder="What will students learn in this course?" />
      </div>
      <div className="instructor-course-form__details">
        <div className="instructor-course-form__field">
          <label htmlFor="course-category">Category</label>
          <select id="course-category" value={f.category} onChange={set('category')}><option value="">None</option>{cats.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}</select>
        </div>
        <div className="instructor-course-form__field">
          <label htmlFor="course-level">Level</label>
          <select id="course-level" value={f.level} onChange={set('level')}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
        </div>
        <div className="instructor-course-form__field">
          <label htmlFor="course-price">Price (₹, 0 = free)</label>
          <input id="course-price" type="number" min="0" value={f.price} onChange={set('price')} />
        </div>
      </div>
      <div className="instructor-course-form__field">
        <label htmlFor="course-thumbnail">Thumbnail</label>
        <input id="course-thumbnail" className="instructor-course-form__file" type="file" accept="image/*" onChange={upload} />
        {f.thumbnail && <img className="instructor-course-form__preview" src={f.thumbnail} alt="Course thumbnail preview" />}
      </div>
      <button className="instructor-course-form__submit">Save and manage content</button>
    </form>
  );
}

const emptyL = { title: '', content: '', videoUrl: '', resourceUrl: '', duration: 5 };
export function ContentManager() {
  const { id } = useParams();
  const [d, setD] = useState(null); const [quizzes, setQuizzes] = useState([]); const [mod, setMod] = useState(''); const [m, setM] = useState({});
  const [form, setForm] = useState(null); // {moduleId, lessonId?, ...fields}
  const [qz, setQz] = useState({ title: '', passMark: 60, questions: [{ question: '', options: ['', '', '', ''], correctIndex: 0 }] });
  const load = async () => {
    setD((await api.get(`/courses/${id}/learn`)).data); setQuizzes((await api.get(`/quizzes/course/${id}`)).data.quizzes);
  };
  useEffect(() => { load().catch((e) => setM({ error: errMsg(e) })); }, [id]);
  const run = async (fn, ok) => { try { await fn(); setM(ok ? { ok } : {}); await load(); } catch (e) { setM({ error: errMsg(e) }); } };
  const saveLesson = (e) => { e.preventDefault(); const { moduleId, lessonId, ...body } = form;
    run(() => (lessonId ? api.put(`/lessons/${lessonId}`, body) : api.post(`/modules/${moduleId}/lessons`, body)), 'Lesson saved').then(() => setForm(null)); };
  const upRes = async (e) => { const file = e.target.files[0]; if (!file) return; const fd = new FormData(); fd.append('file', file);
    try { const r = await api.post('/upload', fd); setForm((x) => ({ ...x, resourceUrl: r.data.url })); setM({ ok: 'Resource uploaded' }); } catch (x) { setM({ error: errMsg(x) }); } };
  const setQ = (i, patch) => setQz({ ...qz, questions: qz.questions.map((q, k) => (k === i ? { ...q, ...patch } : q)) });
  if (!d) return <><Msg {...m} /><p className="muted">Loading…</p></>;
  return (
    <div className="stack">
      <div className="row between"><h1>{d.course.title}: content</h1><Link className="btn ghost" style={{ color: 'var(--ink)' }} to="/instructor">Back</Link></div><Msg {...m} />
      <div className="card row"><input style={{ maxWidth: 300 }} placeholder="New module title" value={mod} onChange={(e) => setMod(e.target.value)} />
        <button className="btn" disabled={!mod} onClick={() => run(() => api.post(`/courses/${id}/modules`, { title: mod }).then(() => setMod('')), 'Module added')}>Add module</button></div>
      {d.modules.map((md) => (
        <div className="card" key={md._id}>
          <div className="row between"><h3>{md.title}</h3><div className="row">
            <button className="btn sm" onClick={() => setForm({ ...emptyL, moduleId: md._id })}>Add lesson</button>
            <button className="btn sm danger" onClick={() => confirm('Delete module and its lessons?') && run(() => api.delete(`/modules/${md._id}`))}>Delete</button></div></div>
          {md.lessons.map((l) => <div key={l._id} className="row between"><span>{l.title}</span><span className="row">
            <button className="btn sm ghost" style={{ color: 'var(--ink)' }} onClick={() => setForm({ ...l, lessonId: l._id })}>Edit</button>
            <button className="btn sm danger" onClick={() => run(() => api.delete(`/lessons/${l._id}`))}>Remove</button></span></div>)}
        </div>))}
      {form && <form className="card stack" onSubmit={saveLesson}><h3>{form.lessonId ? 'Edit lesson' : 'New lesson'}</h3>
        <div><label>Title</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div><label>Content (the AI assistant also reads this)</label><textarea value={form.content || ''} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
        <div><label>Video URL (YouTube)</label><input value={form.videoUrl || ''} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} /></div>
        <div><label>Resource file</label><input type="file" onChange={upRes} />{form.resourceUrl && <small className="muted">{form.resourceUrl}</small>}</div>
        <div className="row"><button className="btn">Save lesson</button><button type="button" className="btn ghost" style={{ color: 'var(--ink)' }} onClick={() => setForm(null)}>Cancel</button></div></form>}

      <h2>Quizzes</h2>
      {quizzes.map((q) => <div className="card row between" key={q._id}><span>{q.title} · {q.questions.length} questions · pass {q.passMark}%</span><button className="btn sm danger" onClick={() => run(() => api.delete(`/quizzes/${q._id}`))}>Delete</button></div>)}
      <div className="card stack"><h3>Create quiz</h3>
        <div className="row"><input style={{ flex: 1 }} placeholder="Quiz title" value={qz.title} onChange={(e) => setQz({ ...qz, title: e.target.value })} />
          <input style={{ width: 110 }} type="number" min="1" max="100" title="Pass mark %" value={qz.passMark} onChange={(e) => setQz({ ...qz, passMark: +e.target.value })} /></div>
        {qz.questions.map((q, i) => (<div key={i} className="stack" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <input placeholder={`Question ${i + 1}`} value={q.question} onChange={(e) => setQ(i, { question: e.target.value })} />
          {q.options.map((o, j) => <div className="row" key={j} style={{ flexWrap: 'nowrap' }}><input type="radio" style={{ width: 'auto' }} name={`c${i}`} checked={q.correctIndex === j} onChange={() => setQ(i, { correctIndex: j })} title="Correct answer" />
            <input placeholder={`Option ${j + 1}`} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === j ? e.target.value : x)) })} /></div>)}</div>))}
        <div className="row"><button className="btn ghost" style={{ color: 'var(--ink)' }} onClick={() => setQz({ ...qz, questions: [...qz.questions, { question: '', options: ['', '', '', ''], correctIndex: 0 }] })}>Add question</button>
          <button className="btn" disabled={!qz.title} onClick={() => run(async () => { await api.post('/quizzes', { courseId: id, ...qz, questions: qz.questions.map((q) => ({ ...q, options: q.options.filter(Boolean) })) });
            setQz({ title: '', passMark: 60, questions: [{ question: '', options: ['', '', '', ''], correctIndex: 0 }] }); }, 'Quiz created')}>Save quiz</button></div>
        <small className="muted">Select the radio button next to the correct option.</small></div>
    </div>
  );
}