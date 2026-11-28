import { useState } from 'react';
import { createRoot } from 'react-dom/client';

function Form() {
  const [s, set] = useState({ summary: '', severity: '', followup: false });
  return (
    <div>
      <label>Summary <input value={s.summary} onChange={(e) => set({ ...s, summary: e.target.value })} /></label>
      <label>Severity
        <select value={s.severity} onChange={(e) => set({ ...s, severity: e.target.value })}>
          <option value="">Pick one</option><option value="low">Low</option><option value="high">High</option>
        </select>
      </label>
      <label><input type="checkbox" checked={s.followup} onChange={(e) => set({ ...s, followup: e.target.checked })} /> Needs follow-up</label>
      <pre id="state">{JSON.stringify(s)}</pre>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<Form />);
