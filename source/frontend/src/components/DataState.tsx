export default function DataState(props: { loading?: boolean; error?: any; empty?: boolean; children?: any }) {
  if (props.loading) return <p>Načítavam…</p>;
  if (props.error)   return <p style={{ color: 'tomato' }}>Chyba: {String(props.error?.message || props.error)}</p>;
  if (props.empty)   return <p className="muted">Žiadne dáta.</p>;
  return props.children;
}
