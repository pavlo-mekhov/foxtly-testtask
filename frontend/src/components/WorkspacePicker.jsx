import { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';

export default function WorkspacePicker({ session, onSelect, onSignOut }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      // RLS ensures we only see workspaces the current user belongs to
      const { data, error } = await supabase.from('workspaces').select('id, name');
      if (error) setError(error.message);
      else setWorkspaces(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.header}>
          <h2>Select a workspace</h2>
          <button style={s.signOut} onClick={onSignOut}>Sign out</button>
        </div>
        <p style={s.email}>{session.user.email}</p>
        {loading && <p style={s.muted}>Loading workspaces…</p>}
        {error && <p style={s.error}>{error}</p>}
        <ul style={s.list}>
          {workspaces.map(ws => (
            <li key={ws.id}>
              <button style={s.wsBtn} onClick={() => onSelect(ws.id)}>
                {ws.name}
              </button>
            </li>
          ))}
          {!loading && workspaces.length === 0 && (
            <p style={s.muted}>No workspaces found. Check your seed data.</p>
          )}
        </ul>
      </div>
    </div>
  );
}

const s = {
  page:    { display:'flex', justifyContent:'center', alignItems:'center', minHeight:'100vh', background:'#f5f5f5' },
  card:    { background:'#fff', padding:'2rem', borderRadius:'10px', width:'400px', boxShadow:'0 2px 12px rgba(0,0,0,.1)' },
  header:  { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'.25rem' },
  email:   { color:'#666', fontSize:'.85rem', marginBottom:'1.25rem' },
  list:    { listStyle:'none', display:'flex', flexDirection:'column', gap:'.5rem' },
  wsBtn:   { width:'100%', padding:'.75rem 1rem', background:'#f0f4ff', border:'1px solid #c7d7f9', borderRadius:'8px', textAlign:'left', fontSize:'1rem', fontWeight:500 },
  signOut: { fontSize:'.8rem', color:'#666', background:'none', border:'none', textDecoration:'underline' },
  muted:   { color:'#888', fontSize:'.9rem' },
  error:   { color:'#dc2626', fontSize:'.85rem' },
};
