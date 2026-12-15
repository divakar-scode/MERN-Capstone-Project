import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/courses');
      setCourses(data.courses);
    } catch (e) {
      setCourses([]);
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadCourses(); }, [loadCourses]);
  const visible = courses.filter((course) => course.title.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className="content-section">
      <div className="section-heading"><div><span className="eyebrow">Course library</span><h1>Explore your next skill</h1></div><input className="search" placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <div className="course-grid">
        {loading && <p className="muted">Loading courses…</p>}
        {!loading && error && <div className="empty-state"><h3>Could not load courses</h3><p className="error">{error}</p><button className="button" onClick={loadCourses}>Try again</button></div>}
        {visible.map((course) => (
          <Link className="course-card" key={course._id} to={`/courses/${course._id}`}>
            <div className="course-art">{course.category?.[0] || 'A'}<span>{course.level}</span></div>
            <p>{course.category}</p><h3>{course.title}</h3><small>{course.instructor?.name || 'Expert instructor'} · {course.modules?.length || 0} modules</small>
          </Link>
        ))}
        {!loading && !error && !visible.length && <div className="empty-state"><h3>No courses published yet</h3><p>Instructors can create and publish courses from the Instructor dashboard.</p></div>}
      </div>
    </section>
  );
}
