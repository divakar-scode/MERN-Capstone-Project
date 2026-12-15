import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const load = () => { api.get('/admin/users').then(({ data }) => setUsers(data.users)); api.get('/admin/stats').then(({ data }) => setStats(data)); };
  useEffect(load, []);
  const update = async (id, changes) => { await api.put(`/admin/users/${id}`, changes); load(); };
  return (
    <section className="content-section"><div className="dashboard-header"><div><span className="eyebrow">Platform control</span><h1>Admin dashboard</h1></div></div>
      <div className="stats"><article><span>Users</span><strong>{stats.users || 0}</strong></article><article><span>Courses</span><strong>{stats.courses || 0}</strong></article><article><span>Enrollments</span><strong>{stats.enrollments || 0}</strong></article></div>
      <h2>User management</h2><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{users.map((user) => <tr key={user._id}><td>{user.name}</td><td>{user.email}</td><td><select value={user.role} onChange={(e) => update(user._id, { role: e.target.value })}><option>student</option><option>instructor</option><option>admin</option></select></td><td><select value={user.status} onChange={(e) => update(user._id, { status: e.target.value })}><option>active</option><option>blocked</option></select></td></tr>)}</tbody></table></div>
    </section>
  );
}
