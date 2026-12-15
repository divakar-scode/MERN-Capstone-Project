import { useAuth } from '../context/AuthContext';
export default function Profile() {
  const { user } = useAuth();
  return <section className="content-section"><div className="profile-card"><div className="avatar large">{user?.name?.[0]}</div><h1>{user?.name}</h1><p>{user?.email}</p><span className="role-pill">{user?.role}</span></div></section>;
}
