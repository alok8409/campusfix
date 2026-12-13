import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { http, toForm } from "../../services/api";
import { issueSchema } from "../../validations/schemas";
import { CATEGORIES } from "../../utils/constants";
import { Field, ImageUploader, Modal, PageHeader, Select } from "../../components/ui";
import { IssueCard } from "../../components/issues";

const EMPTY = { title: "", description: "", category: "", building: "", block: "", floor: "", room: "", additionalDetails: "", additionalInfo: "" };

export default function Report() {
  const [files, setFiles] = useState([]);
  const [duplicates, setDuplicates] = useState(null); // { matches, values }
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(issueSchema), defaultValues: EMPTY });
  const busy = isSubmitting || saving;

  async function create(values) {
    setSaving(true);
    try {
      const issue = await http.post("/issues", toForm(values, files));
      toast.success(`Complaint ${issue.ticketId} submitted`);
      navigate(`/student/issues/${issue._id}`);
    } catch (e) { toast.error(e.message); setSaving(false); }
  }
  const submit = handleSubmit(async (values) => {
    try {
      const matches = await http.post("/issues/check-duplicates", values);
      if (matches.length) setDuplicates({ matches, values });
      else await create(values);
    } catch (e) { toast.error(e.message); }
  });
  async function support(id) {
    setSaving(true);
    try {
      await http.post(`/issues/${id}/support`);
      toast.success("Your support was added");
      navigate(`/student/issues/${id}`);
    } catch (e) { toast.error(e.message); setSaving(false); }
  }
  const input = (name, label, props) => <Field label={label} error={errors[name]}><input className="input" {...props} {...register(name)} /></Field>;

  return (
    <>
      <PageHeader title="Report an issue" subtitle="Give enough detail for staff to find and fix it." />
      <form onSubmit={submit} noValidate className="card max-w-3xl space-y-4">
        {input("title", "Issue title *", { placeholder: "e.g. Projector not turning on" })}
        <Field label="Description *" error={errors.description}><textarea rows={4} className="input" {...register("description")} /></Field>
        <Field label="Category *" error={errors.category}><Select options={CATEGORIES} placeholder="Choose a category" {...register("category")} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("building", "Building *")}{input("block", "Block")}{input("floor", "Floor")}{input("room", "Room number")}
        </div>
        {input("additionalDetails", "Additional location details")}
        <div><p className="mb-2 text-sm font-medium">Photographs (up to 3, 5 MB each)</p><ImageUploader files={files} onChange={setFiles} /></div>
        <Field label="Anything else? (optional)"><textarea rows={2} className="input" {...register("additionalInfo")} /></Field>
        <button className="btn" disabled={busy}>{busy ? "Submitting…" : "Submit complaint"}</button>
      </form>
      {duplicates && (
        <Modal title="Possible duplicate" onClose={() => setDuplicates(null)}>
          <p className="mb-3 text-sm">An issue similar to yours has already been reported at this location.</p>
          <div className="space-y-3">
            {duplicates.matches.map((m) => (
              <IssueCard key={m._id} issue={m}>
                <a className="btn-light" href={`/student/issues/${m._id}`} target="_blank" rel="noreferrer">View Issue</a>
                {m.isOwn ? <span className="self-center text-xs">Reported by you</span>
                  : <button className="btn" disabled={busy || m.supported} onClick={() => support(m._id)}>{m.supported ? "Already supported" : "Support Existing Issue"}</button>}
              </IssueCard>
            ))}
          </div>
          <button className="btn-light mt-4 w-full" disabled={busy} onClick={() => create(duplicates.values)}>{saving ? "Submitting…" : "Report as a New Issue"}</button>
        </Modal>
      )}
    </>
  );
}
