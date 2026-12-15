import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }) {
  const register = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const submit = async (event) => {
    event.preventDefault(); setError('');
    try {
      const { data } = await api.post(`/auth/${register ? 'register' : 'login'}`, form);
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) { setError(err.response?.data?.message || 'Unable to continue'); }
  };
  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">AI-LMS</span>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        {error && <div className="error">{error}</div>}
        {register && <label>Full name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>}
        <label>Email address<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input type="password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        {register && <label>I am joining as<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="student">Student</option><option value="instructor">Instructor</option></select></label>}
        <button className="button wide" type="submit">{register ? 'Create account' : 'Log in'}</button>
      </form>
    </section>
  );
}
