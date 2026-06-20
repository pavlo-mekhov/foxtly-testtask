import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase.js';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const INDUSTRIES = ['Plumbing','HVAC','Electrical','Roofing','General Contracting','Cleaning','Landscaping','Other'];
const TEAM_SIZES = ['Just me','2-5','6-15','16-50','50+'];
const GOALS = [
  'Get more leads/calls',
  'Fill my schedule for next week',
  'Grow a new service line',
  'Improve lead quality',
];

const EMPTY = {
  business_name: '',
  industry: '',
  other_industry: '',
  team_size: '',
  main_goal: '',
  target_cpl: '',
};

export default function OnboardingForm({ session, workspaceId, onBack }) {
  const [fields, setFields] = useState(EMPTY);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved | error
  const [analyzeStatus, setAnalyzeStatus] = useState('idle'); // idle | pending | done | error
  const [report, setReport] = useState(null);
  const [profileExists, setProfileExists] = useState(false);
  const debounceRef = useRef(null);

  // Resume: load existing data on mount
  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('business_profile')
        .select('*')
        .eq('workspace_id', workspaceId)
        .maybeSingle();

      if (data) {
        setProfileExists(true);
        setFields({
          business_name:  data.business_name  ?? '',
          industry:       data.industry       ?? '',
          other_industry: data.other_industry ?? '',
          team_size:      data.team_size      ?? '',
          main_goal:      data.main_goal      ?? '',
          target_cpl:     data.target_cpl     != null ? String(data.target_cpl) : '',
        });
        if (data.report) {
          setReport(data.report);
          setAnalyzeStatus('done');
        }
        if (data.report_status === 'processing') {
          setAnalyzeStatus('pending');
        }
      }
    }
    load();
  }, [workspaceId]);

  // Autosave: debounced 800ms after last keystroke
  function handleChange(key, value) {
    const next = { ...fields, [key]: value };
    setFields(next);
    setSaveStatus('saving');
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => save(next), 800);
  }

  async function save(data) {
    const payload = {
      workspace_id:   workspaceId,
      business_name:  data.business_name  || null,
      industry:       data.industry       || null,
      other_industry: data.other_industry || null,
      team_size:      data.team_size      || null,
      main_goal:      data.main_goal      || null,
      target_cpl:     data.target_cpl !== '' ? parseFloat(data.target_cpl) : null,
    };

    let error;
    if (profileExists) {
      ({ error } = await supabase
        .from('business_profile')
        .update(payload)
        .eq('workspace_id', workspaceId));
    } else {
      ({ error } = await supabase
        .from('business_profile')
        .insert(payload));
      if (!error) setProfileExists(true);
    }

    setSaveStatus(error ? 'error' : 'saved');
  }

  async function handleAnalyze() {
    setAnalyzeStatus('pending');
    setReport(null);

    const { data: { session: currentSession } } = await supabase.auth.getSession();
    const token = currentSession?.access_token;

    const res = await fetch(`${API_URL}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ workspaceId }),
    });

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Analyze failed:', error);
      setAnalyzeStatus('error');
      return;
    }

    const { report } = await res.json();
    setReport(report);
    setAnalyzeStatus('done');
  }

  const saveLabel = { idle: '', saving: 'Saving…', saved: 'Saved', error: 'Save failed' }[saveStatus];

  return (
    <div style={s.page}>
      <div style={s.card}>
        {/* Header */}
        <div style={s.topBar}>
          <button style={s.back} onClick={onBack}>← Workspaces</button>
          <span style={s.saveIndicator}>{saveLabel}</span>
        </div>

        <h2 style={s.heading}>Business Profile</h2>

        {/* Block 1 — Business basics */}
        <section style={s.section}>
          <h3 style={s.sectionTitle}>Business basics</h3>

          <Field label="Business name">
            <input
              style={s.input}
              type="text"
              value={fields.business_name}
              onChange={e => handleChange('business_name', e.target.value)}
              placeholder="e.g. Acme Plumbing"
            />
          </Field>

          <Field label="Industry">
            <select
              style={s.input}
              value={fields.industry}
              onChange={e => handleChange('industry', e.target.value)}
            >
              <option value="">Select…</option>
              {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
          </Field>

          {fields.industry === 'Other' && (
            <Field label="Specify industry">
              <input
                style={s.input}
                type="text"
                value={fields.other_industry}
                onChange={e => handleChange('other_industry', e.target.value)}
                placeholder="Your industry"
              />
            </Field>
          )}

          <Field label="Team size">
            <select
              style={s.input}
              value={fields.team_size}
              onChange={e => handleChange('team_size', e.target.value)}
            >
              <option value="">Select…</option>
              {TEAM_SIZES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
        </section>

        {/* Block 4 — Goals */}
        <section style={s.section}>
          <h3 style={s.sectionTitle}>Goals</h3>

          <Field label="Main goal">
            <div style={s.goalGrid}>
              {GOALS.map(g => (
                <button
                  key={g}
                  style={{ ...s.goalCard, ...(fields.main_goal === g ? s.goalCardActive : {}) }}
                  onClick={() => handleChange('main_goal', g)}
                  type="button"
                >
                  {g}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Target cost per lead (optional)" hint="Leave blank — AI will recommend one">
            <input
              style={{ ...s.input, width: '160px' }}
              type="number"
              min="0"
              step="1"
              value={fields.target_cpl}
              onChange={e => handleChange('target_cpl', e.target.value)}
              placeholder="$"
            />
          </Field>
        </section>

        {/* Analyze button */}
        <button
          style={{ ...s.btn, ...(analyzeStatus === 'pending' ? s.btnDisabled : {}) }}
          onClick={handleAnalyze}
          disabled={analyzeStatus === 'pending'}
          type="button"
        >
          {analyzeStatus === 'pending' ? 'Analyzing… (this takes ~3 s)' : 'Generate AI Strategy'}
        </button>

        {analyzeStatus === 'error' && (
          <p style={s.error}>Analysis failed. Check the console and backend logs.</p>
        )}

        {/* Report display */}
        {report && analyzeStatus === 'done' && <Report report={report} />}
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: '1rem' }}>
      <label style={{ display: 'block', fontSize: '.85rem', fontWeight: 600, marginBottom: '.25rem', color: '#444' }}>
        {label}
      </label>
      {hint && <p style={{ fontSize: '.78rem', color: '#888', marginBottom: '.25rem' }}>{hint}</p>}
      {children}
    </div>
  );
}

function Report({ report }) {
  return (
    <div style={{ marginTop: '2rem', borderTop: '1px solid #eee', paddingTop: '1.5rem' }}>
      <h3 style={{ marginBottom: '1rem' }}>AI Strategy Report</h3>

      <p style={{ color: '#555', marginBottom: '1.25rem' }}>{report.executive_summary}</p>

      <h4>Recommended channels</h4>
      <ul style={{ paddingLeft: '1.2rem', margin: '.5rem 0 1rem' }}>
        {report.recommended_channels?.map(ch => (
          <li key={ch}>
            <strong>{ch}</strong>
            {report.channel_rationale?.[ch] && ` — ${report.channel_rationale[ch]}`}
          </li>
        ))}
      </ul>

      {report.recommended_cpl != null && (
        <p style={{ marginBottom: '1rem' }}>
          <strong>Recommended CPL:</strong> ${report.recommended_cpl}
        </p>
      )}

      <h4>Quick wins</h4>
      <ul style={{ paddingLeft: '1.2rem', margin: '.5rem 0 1rem' }}>
        {report.quick_wins?.map(w => <li key={w}>{w}</li>)}
      </ul>

      <h4>KPIs to track</h4>
      <ul style={{ paddingLeft: '1.2rem', margin: '.5rem 0' }}>
        {report.kpis?.map(k => <li key={k}>{k}</li>)}
      </ul>
    </div>
  );
}

const s = {
  page:          { display:'flex', justifyContent:'center', padding:'2rem 1rem', minHeight:'100vh', background:'#f5f5f5' },
  card:          { background:'#fff', padding:'2rem', borderRadius:'10px', width:'100%', maxWidth:'600px', boxShadow:'0 2px 12px rgba(0,0,0,.1)', alignSelf:'flex-start' },
  topBar:        { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.25rem' },
  back:          { background:'none', border:'none', color:'#2563eb', fontSize:'.9rem', padding:0 },
  saveIndicator: { fontSize:'.8rem', color:'#888' },
  heading:       { marginBottom:'1.5rem' },
  section:       { marginBottom:'1.75rem' },
  sectionTitle:  { fontSize:'1rem', fontWeight:700, marginBottom:'.75rem', color:'#1a1a1a', borderBottom:'1px solid #eee', paddingBottom:'.4rem' },
  input:         { width:'100%', padding:'.5rem .75rem', border:'1px solid #ddd', borderRadius:'6px', fontSize:'1rem' },
  goalGrid:      { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'.5rem' },
  goalCard:      { padding:'.6rem .75rem', border:'1px solid #ddd', borderRadius:'8px', background:'#fafafa', textAlign:'left', fontSize:'.9rem', lineHeight:1.3 },
  goalCardActive:{ borderColor:'#2563eb', background:'#eff6ff', fontWeight:600 },
  btn:           { width:'100%', padding:'.75rem', background:'#2563eb', color:'#fff', border:'none', borderRadius:'8px', fontSize:'1rem', fontWeight:600, marginTop:'.5rem' },
  btnDisabled:   { background:'#93c5fd' },
  error:         { color:'#dc2626', fontSize:'.85rem', marginTop:'.5rem' },
};
