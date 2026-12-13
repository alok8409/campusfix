import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff, Wrench } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { http } from "../../services/api";
import { loginSchema, registerSchema } from "../../validations/schemas";
import { HOME } from "../../utils/constants";
import { Field } from "../../components/ui";

function AuthShell({ title, children }) {
  const { user } = useAuth();
  const { state } = useLocation();
  if (user) return <Navigate to={state?.from?.startsWith(`/${user.role}`) ? state.from : HOME[user.role]} replace />;
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <Link to="/" className="mb-4 flex items-center gap-2 font-bold"><Wrench className="size-5 text-indigo-600" />CampusFix</Link>
        <h1 className="mb-4">{title}</h1>{children}
      </div>
    </div>
  );
}

function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} className="input pr-10" {...props} />
      <button type="button" className="absolute top-2.5 right-3" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function useAuthForm(schema, url, defaults) {
  const { setUser } = useAuth();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  const submit = form.handleSubmit(async ({ confirm, ...values }) => {
    try { setUser(await http.post(url, values)); }
    catch (e) { toast.error(e.message); }
  });
  return { ...form, submit };
}

export function Login() {
  const { register, submit, formState: { errors, isSubmitting } } = useAuthForm(loginSchema, "/auth/login", { email: "", password: "", remember: false });
  return (
    <AuthShell title="Log in">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" error={errors.email}><input type="email" className="input" autoComplete="email" {...register("email")} /></Field>
        <Field label="Password" error={errors.password}><PasswordInput autoComplete="current-password" {...register("password")} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register("remember")} />Remember me for 7 days</label>
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting ? "Logging in…" : "Log in"}</button>
        <p className="text-center text-sm">New student? <Link className="link" to="/register">Create an account</Link></p>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { register, submit, watch, formState: { errors, isSubmitting } } = useAuthForm(registerSchema, "/auth/register",
    { name: "", email: "", studentId: "", academicDepartment: "", password: "", confirm: "" });
  const pw = watch("password");
  const score = [pw.length >= 8, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
  return (
    <AuthShell title="Create student account">
      <form onSubmit={submit} noValidate className="space-y-3">
        {[["name", "Full name", "text"], ["email", "University email", "email"], ["studentId", "Student ID", "text"], ["academicDepartment", "Department", "text"]].map(([n, l, t]) =>
          <Field key={n} label={l} error={errors[n]}><input type={t} className="input" {...register(n)} /></Field>)}
        <Field label="Password" error={errors.password}><PasswordInput autoComplete="new-password" {...register("password")} /></Field>
        {pw && <p className="text-xs text-slate-500">Strength: <b>{["Very weak", "Weak", "Fair", "Good", "Strong"][score]}</b></p>}
        <Field label="Confirm password" error={errors.confirm}><PasswordInput autoComplete="new-password" {...register("confirm")} /></Field>
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting ? "Creating…" : "Register"}</button>
        <p className="text-center text-sm">Already registered? <Link className="link" to="/login">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
