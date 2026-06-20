import { useState } from 'react';
import { supabase } from '../supabase.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h1 style={s.title}>Foxtly</h1>
        <p style={s.sub}>Sign in to continue</p>
        <form onSubmit={handleSubmit} style={s.form}>
          <label style={s.label}>Email</label>
          <input
            style={s.input}
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          <label style={s.label}>Password</label>
          <input
            style={s.input}
            type="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          {error && <p style={s.error}>{error}</p>}
          <button style={s.btn} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

const s = {
  page:  { display:'flex', justifyContent:'center', alignItems:'center', minHeight:'100vh', background:'#f5f5f5' },
  card:  { background:'#fff', padding:'2rem', borderRadius:'10px', width:'360px', boxShadow:'0 2px 12px rgba(0,0,0,.1)' },
  title: { fontSize:'1.8rem', marginBottom:'.25rem' },
  sub:   { color:'#666', marginBottom:'1.5rem' },
  form:  { display:'flex', flexDirection:'column', gap:'.5rem' },
  label: { fontSize:'.85rem', fontWeight:600, color:'#444' },
  input: { padding:'.5rem .75rem', border:'1px solid #ddd', borderRadius:'6px', fontSize:'1rem' },
  btn:   { marginTop:'.5rem', padding:'.65rem', background:'#2563eb', color:'#fff', border:'none', borderRadius:'6px', fontSize:'1rem', fontWeight:600 },
  error: { color:'#dc2626', fontSize:'.85rem' },
};
