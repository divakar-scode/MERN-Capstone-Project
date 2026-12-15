import { Navigate, Route, Routes, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';
import AuthPage from './pages/AuthPage';
import Courses from './pages/Courses';
import Dashboard from './pages/Dashboard';
import Learning from './pages/Learning';
import Instructor, { ContentManager, CourseForm } from './pages/Instructor';
import Admin from './pages/Admin';
import Profile from './pages/Profile';

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-center">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function Layout({ children }) {
  const { user, logout } = useAuth();
  return (
    <>
      <nav className="nav">
        <Link className="brand" to="/">AI<span>LMS</span></Link>
        <div className="nav-links"><Link to="/courses">Explore</Link>{user && <Link to="/dashboard">Dashboard</Link>}{user?.role === 'instructor' && <Link to="/instructor">Instructor</Link>}{user?.role === 'admin' && <Link to="/admin">Admin</Link>}</div>
        {user ? <div className="nav-actions"><Link className="avatar" to="/profile">{user.name?.[0] || 'U'}</Link><button className="text-button" onClick={logout}>Logout</button></div> : <div className="nav-actions"><Link className="button ghost" to="/login">Log in</Link><Link className="button" to="/register">Get started</Link></div>}
      </nav>
      <main>{children}</main>
    </>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:id" element={<Learning />} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/instructor" element={<Protected roles={['instructor','admin']}><Instructor /></Protected>} />
        <Route path="/instructor/courses/new" element={<Protected roles={['instructor','admin']}><CourseForm /></Protected>} />
        <Route path="/instructor/courses/:id/edit" element={<Protected roles={['instructor','admin']}><CourseForm /></Protected>} />
        <Route path="/instructor/courses/:id/content" element={<Protected roles={['instructor','admin']}><ContentManager /></Protected>} />
        <Route path="/admin" element={<Protected roles={['admin']}><Admin /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
