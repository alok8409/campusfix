import { useEffect, useState } from "react";
import { AlertCircle, Inbox, Upload, X } from "lucide-react";
import { toast } from "sonner";

const tones = {
  Submitted: "bg-slate-100 text-slate-700", "Under Review": "bg-amber-100 text-amber-800", Assigned: "bg-violet-100 text-violet-800",
  "In Progress": "bg-blue-100 text-blue-800", Resolved: "bg-emerald-100 text-emerald-800", Reopened: "bg-orange-100 text-orange-800",
  Rejected: "bg-red-100 text-red-800", low: "bg-slate-100 text-slate-600", medium: "bg-sky-100 text-sky-800",
  high: "bg-orange-100 text-orange-800", critical: "bg-red-100 text-red-800",
};
const Badge = ({ value }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap capitalize ${tones[value]}`}>{value}</span>;
export const StatusBadge = ({ status }) => <Badge value={status} />;
export const PriorityBadge = ({ priority }) => <Badge value={priority} />;

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div><h1>{title}</h1>{subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}</div>{children}
  </div>
);
export const StatCard = ({ label, value, icon: Icon }) => (
  <div className="card flex items-center justify-between">
    <div><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></div>
    {Icon && <Icon className="size-8 text-indigo-500" />}
  </div>
);
export const EmptyState = ({ title = "Nothing here yet", children }) => (
  <div className="flex flex-col items-center gap-2 py-10 text-slate-500"><Inbox className="size-8" /><p className="text-sm">{title}</p>{children}</div>
);
export const ErrorState = ({ message, onRetry }) => (
  <div className="card flex flex-col items-center gap-3 py-10 text-center" role="alert">
    <AlertCircle className="size-8 text-red-500" /><p className="text-sm">{message}</p>
    {onRetry && <button className="btn-light" onClick={onRetry}>Try again</button>}
  </div>
);
export const Skeleton = () => (
  <div className="animate-pulse space-y-3" aria-label="Loading">{[1, 2, 3].map((n) => <div key={n} className="h-16 rounded-xl bg-slate-200" />)}</div>
);
/** Shows loading and error states, then renders the data. */
export const Loaded = ({ query, children }) =>
  query.data ? children(query.data) : query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : <Skeleton />;

export const Field = ({ label, error, children }) => (
  <label className="block text-sm font-medium text-slate-700">{label}<div className="mt-1 font-normal">{children}</div>
    {error && <p className="mt-1 text-xs font-normal text-red-600">{error.message || error}</p>}
  </label>
);
export const Select = ({ options, placeholder, ...props }) => (
  <select className="input capitalize" {...props}>
    {placeholder && <option value="">{placeholder}</option>}
    {options.map((o) => typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);
export const Pagination = ({ page, pages, onChange }) => pages > 1 && (
  <div className="mt-4 flex items-center justify-end gap-3 text-sm">
    <button className="btn-light" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
    <span>Page {page} of {pages}</span>
    <button className="btn-light" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
  </div>
);
export const Modal = ({ title, onClose, children }) => {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="card max-h-[90vh] w-full max-w-md overflow-y-auto">
        <div className="mb-4 flex justify-between"><h2>{title}</h2><button onClick={onClose} aria-label="Close"><X className="size-5" /></button></div>
        {children}
      </div>
    </div>
  );
};
export const ConfirmationDialog = ({ title, message, onConfirm, onClose }) => (
  <Modal title={title} onClose={onClose}>
    <p className="mb-4 text-sm">{message}</p>
    <div className="flex justify-end gap-2"><button className="btn-light" onClick={onClose}>Cancel</button><button className="btn" onClick={onConfirm}>Confirm</button></div>
  </Modal>
);

export function ImageUploader({ files, onChange }) {
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach(URL.revokeObjectURL);
  }, [files]);
  const add = (e) => {
    const good = [...e.target.files].filter((f) => {
      const valid = ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= 5 * 1024 * 1024;
      if (!valid) toast.error(`${f.name}: use JPG, PNG or WEBP up to 5 MB`);
      return valid;
    });
    if (files.length + good.length > 3) toast.error("Maximum 3 images");
    onChange([...files, ...good].slice(0, 3));
    e.target.value = "";
  };
  return (
    <div className="flex flex-wrap gap-3">
      {urls.map((url, i) => (
        <div key={url} className="relative">
          <img src={url} alt={files[i]?.name} className="size-24 rounded-lg border object-cover" />
          <button type="button" aria-label="Remove image" className="absolute -top-2 -right-2 rounded-full bg-slate-800 p-1 text-white"
            onClick={() => onChange(files.filter((_, n) => n !== i))}><X className="size-3" /></button>
        </div>
      ))}
      {files.length < 3 && (
        <label className="flex size-24 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-500">
          <Upload className="mb-1 size-5" />Add photo
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={add} />
        </label>
      )}
    </div>
  );
}
export const Gallery = ({ title, images }) => images?.length > 0 && (
  <div><h2 className="mb-2">{title}</h2><div className="flex flex-wrap gap-3">
    {images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt={title} className="h-32 w-40 rounded-lg border object-cover" /></a>)}
  </div></div>
);
