"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Info, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { env } from "@/lib/env";
import {
  AuthClientError,
  signInWithGoogle,
  signUp,
} from "@/lib/auth/client";
import {
  getAuthRedirect,
  getLoginHref,
} from "@/lib/auth/redirect";
import { toast } from "sonner";

const profilePhotoUrlSchema = z.string().trim().refine(
  (value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      return (
        (url.protocol === "https:" || url.protocol === "http:") &&
        url.username === "" &&
        url.password === ""
      );
    } catch {
      return false;
    }
  },
  { message: "Enter a valid http or https URL." },
);

const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, "Enter your full name.").max(100),
    email: z.string().trim().email("Enter a valid email address."),
    profilePhotoUrl: profilePhotoUrlSchema,
    password: z
      .string()
      .min(6, "Use at least 6 characters.")
      .regex(/[a-z]/, "Include at least one lowercase letter.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .max(128, "Use no more than 128 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type RegisterFields = z.infer<typeof registerSchema>;

function fieldErrorId(name: keyof RegisterFields): string {
  return `${name}-error`;
}

function registrationErrorMessage(error: unknown): string {
  if (!(error instanceof AuthClientError)) {
    return "We couldn’t create your account. Check your details and try again.";
  }
  if (error.status === 429) {
    return "Too many attempts. Wait a moment, then try again.";
  }
  if (
    (error.status === 422 || error.status === 409) &&
    /already exists/i.test(error.message)
  ) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (error.code === "NETWORK_ERROR" || error.code === "SERVICE_UNAVAILABLE") {
    return error.message;
  }
  return "We couldn’t create your account. Check your details and try again.";
}

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const destination = getAuthRedirect(next);
  const loginHref = getLoginHref(next);
  const [formError, setFormError] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const form = useForm<RegisterFields>({
    resolver: zodResolver(registerSchema),
    mode: "onBlur",
    defaultValues: {
      fullName: "",
      email: "",
      profilePhotoUrl: "",
      password: "",
      confirmPassword: "",
    },
  });

  const busy = form.formState.isSubmitting || googlePending;
  const errors = form.formState.errors;

  async function onSubmit(values: RegisterFields) {
    setFormError(null);
    try {
      const user = await signUp({
        name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        ...(values.profilePhotoUrl.trim() !== ""
          ? { image: values.profilePhotoUrl.trim() }
          : {}),
      });

      if (user.role !== "buyer") {
        throw new AuthClientError(
          "The authentication server returned an unexpected account role.",
          "INVALID_RESPONSE",
        );
      }

      toast.success("Your Buyer account is ready.");
      router.replace(destination);
    } catch (error) {
      const message = registrationErrorMessage(error);
      setFormError(message);
      form.setValue("password", "");
      form.setValue("confirmPassword", "");
      toast.error(message);
    }
  }

  async function onGoogleSignup() {
    setFormError(null);
    setGooglePending(true);
    try {
      await signInWithGoogle(destination);
    } catch (error) {
      const message = registrationErrorMessage(error);
      setFormError(message);
      toast.error(message);
      setGooglePending(false);
    }
  }

  return (
    <AuthShell>
      <div className="mb-8">
        <h1 className="font-heading text-h1 font-bold tracking-[-0.035em]">
          Create your account
        </h1>
        <p className="mt-3 max-w-measure text-body text-secondary">
          New accounts start as Buyers. Apply to sell after you sign in.
        </p>
      </div>

      <div className="mb-6 flex items-start gap-3 border-l-2 border-focus-ring bg-subtle px-4 py-3">
        <Info
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-secondary"
        />
        <p className="text-body-sm text-secondary">
          Every new account is a Buyer. Seller access follows approval of an
          application.
        </p>
      </div>

      {formError !== null && (
        <div
          role="alert"
          aria-label="Registration error"
          className="mb-5 border border-danger-border bg-danger-bg px-4 py-3 text-body-sm text-danger"
        >
          {formError}
        </div>
      )}

      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 rounded-xl border border-default bg-surface p-4 sm:p-5">
        <fieldset disabled={busy} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="fullName" className="text-label text-foreground">
              Full name
            </label>
            <Input
              id="fullName"
              autoComplete="name"
              placeholder="Your name"
              aria-invalid={errors.fullName ? true : undefined}
              aria-describedby={errors.fullName ? fieldErrorId("fullName") : undefined}
              {...form.register("fullName")}
            />
            {errors.fullName?.message && (
              <p id={fieldErrorId("fullName")} className="text-body-sm text-danger">
                {errors.fullName.message}
              </p>
            )}
          </div>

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
              aria-describedby={errors.email ? fieldErrorId("email") : undefined}
              {...form.register("email")}
            />
            {errors.email?.message && (
              <p id={fieldErrorId("email")} className="text-body-sm text-danger">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profilePhotoUrl" className="text-label text-foreground">
              Profile photo URL{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="profilePhotoUrl"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="https://example.com/photo.jpg"
              aria-invalid={errors.profilePhotoUrl ? true : undefined}
              aria-describedby={
                errors.profilePhotoUrl ? fieldErrorId("profilePhotoUrl") : undefined
              }
              {...form.register("profilePhotoUrl")}
            />
            {errors.profilePhotoUrl?.message && (
              <p
                id={fieldErrorId("profilePhotoUrl")}
                className="text-body-sm text-danger"
              >
                {errors.profilePhotoUrl.message}
              </p>
            )}
          </div>

          <PasswordField
            id="password"
            label="Password"
            visible={passwordVisible}
            onToggle={() => setPasswordVisible((visible) => !visible)}
            error={errors.password?.message}
            helper="At least 6 characters, with uppercase and lowercase letters."
            registration={form.register("password")}
          />

          <PasswordField
            id="confirmPassword"
            label="Confirm password"
            visible={confirmationVisible}
            onToggle={() => setConfirmationVisible((visible) => !visible)}
            error={errors.confirmPassword?.message}
            registration={form.register("confirmPassword")}
          />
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
              Creating account…
            </>
          ) : (
            "Create account"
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
              onClick={() => void onGoogleSignup()}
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
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-medium text-link underline-offset-4 hover:text-link-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

type PasswordFieldProps = {
  id: "password" | "confirmPassword";
  label: string;
  visible: boolean;
  onToggle: () => void;
  error?: string;
  helper?: string;
  registration: ReturnType<ReturnType<typeof useForm<RegisterFields>>["register"]>;
};

function PasswordField({
  id,
  label,
  visible,
  onToggle,
  error,
  helper,
  registration,
}: PasswordFieldProps) {
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-label text-foreground">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [helper && !error ? helperId : null, error ? errorId : null]
              .filter(Boolean)
              .join(" ") || undefined
          }
          {...registration}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={onToggle}
          className="absolute right-0 top-0 h-11 w-11 rounded-sm text-secondary hover:text-foreground"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </Button>
      </div>
      {helper && !error && (
        <p id={helperId} className="text-body-sm text-muted-foreground">
          {helper}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-body-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
