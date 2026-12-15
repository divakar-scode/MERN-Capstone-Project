import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Learning() {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [message, setMessage] = useState('');
  const [answer, setAnswer] = useState('');
  useEffect(() => { api.get(`/courses/${id}`).then(({ data }) => setCourse(data.course)).catch(() => {}); }, [id]);
  const enroll = async () => { await api.post('/enrollments', { courseId: id }); };
  const complete = async (lessonId) => { await api.put(`/progress/${id}`, { lessonId }); };
  const askAI = async (event) => {
    event.preventDefault();
    const { data } = await api.post('/ai/chat', { message, courseId: id });
    setAnswer(data.answer); setMessage('');
  };
  if (!course) return <div className="page-center">Loading course...</div>;
  const modules = course.modules?.length ? course.modules : [{ title: 'Course introduction', lessons: [{ _id: 'intro', title: 'Welcome', content: course.description }] }];
  return (
    <section className="learning-layout">
      <aside className="course-sidebar"><LinkBack /><h3>{course.title}</h3>{modules.map((module, mi) => <div className="module" key={mi}><b>{module.title}</b>{module.lessons?.map((lesson) => <button key={lesson._id} onClick={() => complete(lesson._id)}>{lesson.title}</button>)}</div>)}</aside>
      <div className="lesson"><span className="eyebrow">{course.category} · {course.level}</span><h1>{course.title}</h1><p>{course.description || 'Complete the lessons in this course and track your progress.'}</p>{user?.role === 'student' && <button className="button" onClick={enroll}>Enroll in course</button>}</div>
      <aside className="ai-panel"><h3><span className="spark">✦</span> AI Study Assistant</h3><div className="chat-answer">{answer || 'Ask me to explain a topic or create practice questions.'}</div><form onSubmit={askAI}><input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about this course..." /><button>Send</button></form></aside>
    </section>
  );
}
function LinkBack() { return <a href="/courses" className="back-link">← All courses</a>; }
