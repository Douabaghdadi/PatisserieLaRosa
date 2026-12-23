export default function CartNotices({ notices }: { notices: string[] }) {
  if (notices.length === 0) return null;
  return (
    <div role="status" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px', fontSize: '14px' }}>
      {notices.map(notice => <div key={notice}>{notice}</div>)}
    </div>
  );
}
