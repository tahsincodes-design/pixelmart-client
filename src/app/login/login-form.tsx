"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthShell } from "@/components/auth/auth-shell";
import { useAuthSession } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { env } from "@/lib/env";
import { AuthClientError, signIn, signInWithGoogle } from "@/lib/auth/client";
import {
  getAuthRedirectForRole,
  getLoginHref,
  getRegisterHref,
} from "@/lib/auth/redirect";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type LoginFields = z.infer<typeof loginSchema>;

function loginErrorMessage(error: unknown): string {
  if (error instanceof AuthClientError && error.status === 401) {
    return "Email or password is incorrect.";
  }
  if (error instanceof AuthClientError && error.status === 429) {
    return "Too many attempts. Wait a moment, then try again.";
  }
  if (
    error instanceof AuthClientError &&
    (error.code === "NETWORK_ERROR" || error.code === "SERVICE_UNAVAILABLE")
  ) {
    return error.message;
  }
  return "We couldn’t sign you in. Check your details and try again.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, isLoading: sessionLoading } = useAuthSession();
  const next = searchParams.get("next");
  const expiredSession = searchParams.get("expired") === "1";
  const registerHref = getRegisterHref(next);
  const [formError, setFormError] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const form = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
    defaultValues: { email: "", password: "" },
  });
  const busy = form.formState.isSubmitting || googlePending;
  const errors = form.formState.errors;
  const hasSession = session !== null;

  useEffect(() => {
    if (
      sessionLoading ||
      session === null ||
      session.session.expiresAt.getTime() <= Date.now()
    ) {
      return;
    }

    router.replace(getAuthRedirectForRole(next, session.user.role));
  }, [next, router, session, sessionLoading]);

  if (sessionLoading || hasSession) {
    return (
      <AuthShell>
        <div role="status" className="flex items-center gap-3 text-body text-secondary">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
          {hasSession ? "Opening your account…" : "Checking your session…"}
        </div>
      </AuthShell>
    );
  }

  async function onSubmit(values: LoginFields) {
    setFormError(null);
    try {
      const user = await signIn({
        email: values.email.trim(),
        password: values.password,
      });
      toast.success("You’re signed in.");
      router.replace(getAuthRedirectForRole(next, user.role));
    } catch (error) {
      const message = loginErrorMessage(error);
      setFormError(message);
      form.setValue("password", "");
      toast.error(message);
    }
  }

  async function onGoogleSignin() {
    setFormError(null);
    setGooglePending(true);
    try {
      await signInWithGoogle(getLoginHref(next));
    } catch (error) {
      const message = loginErrorMessage(error);
      setFormError(message);
      toast.error(message);
      setGooglePending(false);
    }
  }

  return (
    <AuthShell>
      <div className="mb-8">
        <h1 className="font-heading text-h1 font-bold tracking-[-0.035em]">
          Sign in
        </h1>
        <p className="mt-3 text-body text-secondary">
          Use your PixelMart email and password.
        </p>
      </div>

      {expiredSession && (
        <div
          role="status"
          className="mb-5 border border-warning-border bg-warning-bg px-4 py-3 text-body-sm text-warning"
        >
          Your session expired. Sign in again to continue.
        </div>
      )}

      {formError !== null && (
        <div
          role="alert"
          aria-label="Sign-in error"
          className="mb-5 border border-danger-border bg-danger-bg px-4 py-3 text-body-sm text-danger"
        >
          {formError}
        </div>
      )}

      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 rounded-xl border border-default bg-surface p-4 sm:p-5">
        <fieldset disabled={busy} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-label text-foreground">
              Email
            </label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...form.register("email")}
            />
            {errors.email?.message && (
              <p id="email-error" className="text-body-sm text-danger">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-label text-foreground">
              Password
            </label>
            <div className="relative">
              <Input
                id="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete="current-password"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? "password-error" : undefined}
                className="pr-12"
                {...form.register("password")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                aria-pressed={passwordVisible}
                onClick={() => setPasswordVisible((visible) => !visible)}
                className="absolute right-0 top-0 h-11 w-11 rounded-sm text-secondary hover:text-foreground"
              >
                {passwordVisible ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </Button>
            </div>
            {errors.password?.message && (
              <p id="password-error" className="text-body-sm text-danger">
                {errors.password.message}
              </p>
            )}
          </div>
        </fieldset>

        <Button
          type="submit"
          size="lg"
          disabled={busy}
          className="burgundy-btn h-11 w-full rounded-sm text-button"
        >
          {form.formState.isSubmitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>

        {env.googleAuthEnabled && (
          <>
            <div className="flex items-center gap-4 py-1">
              <span className="h-px flex-1 bg-border-default" />
              <span className="text-body-sm text-muted-foreground">
                or continue with
              </span>
              <span className="h-px flex-1 bg-border-default" />
            </div>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={() => void onGoogleSignin()}
              className="h-11 w-full rounded-sm border-default bg-surface text-button hover:bg-raised"
            >
              {googlePending ? (
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <span aria-hidden="true" className="font-heading text-lg font-bold text-[#4285f4]">
                  G
                </span>
              )}
              {googlePending ? "Connecting to Google…" : "Continue with Google"}
            </Button>
          </>
        )}
      </form>

      <p className="mt-6 text-body-sm text-secondary">
        New to PixelMart?{" "}
        <Link
          href={registerHref}
          className="font-medium text-link underline-offset-4 hover:text-link-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
