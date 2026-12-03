import Link from "next/link";

const icon = (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
);

/** A small pencil for editing. Pass href to go to an edit page, or onClick to open an inline editor. */
export default function EditPencil({ label, href, onClick }: { label: string; href?: string; onClick?: () => void }) {
  return href
    ? <Link href={href} className="edit-pencil" aria-label={label} title={label}>{icon}</Link>
    : <button type="button" className="edit-pencil" aria-label={label} title={label} onClick={onClick}>{icon}</button>;
}
