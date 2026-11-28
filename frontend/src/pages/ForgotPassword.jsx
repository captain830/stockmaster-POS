import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { authApi } from "../services/authApi.js";

const schema = z.object({ email: z.string().email("Enter a valid email") });

export default function ForgotPassword() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState(null);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(data);
      toast.success(res.message || "If that email exists, a reset link was sent");
      setSent(true);
      if (res.devToken) setDevToken(res.devToken);
    } catch (err) {
      toast.error(err.response?.data?.message || "Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full max-w-md space-y-5 border rounded-lg p-8 bg-card"
        noValidate
      >
        <div>
          <h1 className="text-2xl font-semibold">Forgot password</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Enter your email and we&apos;ll generate a reset link.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium">Email</label>
          <input
            id="email"
            type="email"
            {...register("email")}
            className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>

        <button
          type="submit"
          disabled={submitting || sent}
          className="w-full bg-primary text-primary-foreground py-2 rounded-md hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Sending…" : sent ? "Sent" : "Send reset link"}
        </button>

        {devToken && (
          <div className="text-xs bg-muted p-3 rounded-md space-y-1">
            <p className="font-medium">Dev mode — reset token:</p>
            <code className="break-all text-[11px]">{devToken}</code>
            <p>
              <Link to={`/reset-password?token=${devToken}`} className="text-primary hover:underline">
                Go to reset page →
              </Link>
            </p>
          </div>
        )}

        <p className="text-sm text-center text-muted-foreground">
          <Link to="/login" className="hover:underline">Back to sign in</Link>
        </p>
      </form>
    </div>
  );
}
