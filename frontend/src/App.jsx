import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import Login from './components/Login.jsx';
import WorkspacePicker from './components/WorkspacePicker.jsx';
import OnboardingForm from './components/OnboardingForm.jsx';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [workspaceId, setWorkspaceId] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <p style={styles.center}>Loading…</p>;

  if (!session) return <Login />;

  if (!workspaceId) {
    return (
      <WorkspacePicker
        session={session}
        onSelect={setWorkspaceId}
        onSignOut={() => supabase.auth.signOut()}
      />
    );
  }

  return (
    <OnboardingForm
      session={session}
      workspaceId={workspaceId}
      onBack={() => setWorkspaceId(null)}
    />
  );
}

const styles = {
  center: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' },
};
