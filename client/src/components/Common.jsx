import { Link, Navigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext';

export function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted pad">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

export const Msg = ({ error, ok }) => (error ? <p className="alert err">{error}</p> : ok ? <p className="alert ok">{ok}</p> : null);

export function CourseCard({ c }) {
  return (
    <Link to={`/courses/${c._id}`} className="card course">
      <div className="thumb" style={c.thumbnail ? { backgroundImage: `url(${c.thumbnail})` } : undefined}>{!c.thumbnail && <span>{c.title.slice(0, 2)}</span>}</div>
      <div className="body">
        <span className="tag">{c.categoryId?.name || 'General'} · {c.level}</span>
        <h3>{c.title}</h3>
        <p className="muted clamp">{c.description}</p>
        <div className="row between"><small>{c.instructorId?.name}</small><strong>{c.price > 0 ? `₹${c.price}` : 'Free'}</strong></div>
      </div>
    </Link>
  );
}

export const Bar = ({ value }) => <div className="bar"><i style={{ width: `${value}%` }} /></div>;
