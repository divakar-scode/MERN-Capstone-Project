import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  useEffect(() => {
    if (user?.role === 'student') api.get('/enrollments/my').then(({ data }) => setEnrollments(data.enrollments)).catch(() => {});
  }, [user]);
  return (
    <section className="content-section">
      <div className="dashboard-header"><div><span className="eyebrow">Your learning</span><h1>Good to see you, {user?.name?.split(' ')[0]}</h1></div></div>
      {user?.role === 'student' ? <>
        <div className="stats"><article><span>Enrolled</span><strong>{enrollments.length}</strong></article><article><span>In progress</span><strong>{enrollments.filter((item) => item.completionStatus !== 'completed').length}</strong></article><article><span>Completed</span><strong>{enrollments.filter((item) => item.completionStatus === 'completed').length}</strong></article></div>
        <h2>Continue learning</h2>
        <div className="course-grid">{enrollments.map((item) => <Link className="course-card" key={item._id} to={`/courses/${item.course._id}`}><div className="course-art">{item.course.title[0]}</div><h3>{item.course.title}</h3><div className="progress"><i style={{ width: `${item.percentage}%` }} /></div><small>{item.percentage}% complete</small></Link>)}</div>
        {!enrollments.length && <div className="empty-state"><h3>Ready for your first course?</h3><Link className="button" to="/courses">Browse courses</Link></div>}
      </> : <div className="empty-state"><h3>{user?.role === 'admin' ? 'Administration overview' : 'Instructor workspace'}</h3><p>Use the role navigation to manage platform activity.</p></div>}
    </section>
  );
}
