"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowUpRight, LoaderCircle, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { useAuthSession } from "@/components/providers/auth-provider";
import { ProfileAvatar } from "@/components/profile/profile-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProfile, type AuthUser } from "@/lib/auth/client";

const ROLE_LABELS = {
  buyer: "Buyer",
  seller: "Seller",
  admin: "Admin",
} as const;

export function ProfileView() {
  const { session, isLoading, error, refreshSession } = useAuthSession();
  const [refreshing, setRefreshing] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshSession();
      setRetryError(null);
    } catch (caught) {
      setRetryError(
        caught instanceof Error
          ? caught.message
          : "Your profile could not be refreshed. Try again.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  if (isLoading) {
    return (
      <main
        id="main-content"
        aria-busy="true"
        className="container-page py-10 sm:py-14 lg:py-16"
      >
        <span className="sr-only">Loading your profile…</span>
        <div aria-hidden="true" className="pm-skeleton h-12 w-60 bg-raised" />
        <div
          aria-hidden="true"
          className="pm-skeleton mt-8 h-56 max-w-2xl bg-raised"
        />
      </main>
    );
  }

  if (error !== null || session === null) {
    return (
      <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
        <section
          role="alert"
          className="max-w-measure border-l-2 border-danger-border pl-5"
        >
          <h1 className="font-heading text-h2 font-bold">
            We couldn’t load your profile
          </h1>
          <p className="mt-3 text-body text-secondary">
            {error instanceof Error
              ? error.message
              : "Your account details are not available right now."}
          </p>
          {retryError !== null && (
            <p role="status" className="mt-2 text-body-sm text-danger">
              {retryError}
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="mt-5 h-11 rounded-sm border-strong bg-raised text-button text-foreground hover:bg-inset"
          >
            <RotateCw
              aria-hidden="true"
              className={`size-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`}
            />
            Try again
          </Button>
        </section>
      </main>
    );
  }

  return <ProfileDetails user={session.user} refreshSession={refreshSession} />;
}

function ProfileDetails({
  user,
  refreshSession,
}: {
  user: AuthUser;
  refreshSession: () => Promise<void>;
}) {
  const [name, setName] = useState(user.name);
  const [image, setImage] = useState(user.image ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const role = ROLE_LABELS[user.role];

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameError(null);
    setImageError(null);
    setSaveError(null);

    const trimmedName = name.trim();
    const trimmedImage = image.trim();
    let valid = true;

    if (trimmedName.length === 0 || trimmedName.length > 100) {
      setNameError("Enter a name using 1 to 100 characters.");
      valid = false;
    }

    if (trimmedImage !== "") {
      try {
        const url = new URL(trimmedImage);
        if (
          (url.protocol !== "https:" && url.protocol !== "http:") ||
          url.username !== "" ||
          url.password !== "" ||
          trimmedImage.length > 2048
        ) {
          throw new Error("Invalid profile image URL.");
        }
      } catch {
        setImageError("Enter a valid http or https image URL.");
        valid = false;
      }
    }

    if (!valid) return;

    setSaving(true);
    try {
      await updateProfile({
        name: trimmedName,
        image: trimmedImage === "" ? null : trimmedImage,
      });
      await refreshSession();
      toast.success("Your profile has been saved.");
    } catch (caught) {
      setSaveError(
        caught instanceof Error
          ? caught.message
          : "Your profile could not be saved. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
      <header className="max-w-measure">
        <h1 className="font-heading text-display-l font-bold tracking-[-0.035em]">
          Your profile
        </h1>
        <p className="mt-4 text-body text-secondary">
          Update the name and image shown on your PixelMart account.
        </p>
      </header>

      <section
        aria-labelledby="profile-editor-title"
        className="mt-8 max-w-3xl rounded-sm border border-default bg-surface p-5 sm:p-7"
      >
        <div className="flex items-center gap-4 border-b border-subtle pb-6">
          <ProfileAvatar
            image={image}
            name={name}
            className="size-16 text-h4"
          />
          <div className="min-w-0">
            <h2 className="truncate font-heading text-h3 font-semibold">
              {name.trim() || "Your name"}
            </h2>
            <p className="mt-1 truncate text-body-sm text-secondary">
              {user.email}
            </p>
          </div>
        </div>

        <form noValidate onSubmit={(event) => void handleSave(event)} className="pt-6">
          <h2
            id="profile-editor-title"
            className="font-heading text-h4 font-semibold"
          >
            Personal details
          </h2>

          {saveError !== null && (
            <p
              role="alert"
              className="mt-4 border border-danger-border bg-danger-bg px-4 py-3 text-body-sm text-danger"
            >
              {saveError}
            </p>
          )}

          <div className="mt-5 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-label text-foreground">
                Name
              </label>
              <Input
                id="profile-name"
                autoComplete="name"
                value={name}
                maxLength={100}
                aria-invalid={nameError !== null}
                aria-describedby={nameError !== null ? "profile-name-error" : undefined}
                onChange={(event) => setName(event.currentTarget.value)}
              />
              {nameError !== null && (
                <p id="profile-name-error" className="text-body-sm text-danger">
                  {nameError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-image" className="text-label text-foreground">
                Profile image URL
              </label>
              <Input
                id="profile-image"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://example.com/photo.jpg"
                value={image}
                maxLength={2048}
                aria-invalid={imageError !== null}
                aria-describedby={
                  imageError !== null ? "profile-image-error" : "profile-image-help"
                }
                onChange={(event) => setImage(event.currentTarget.value)}
              />
              <p
                id={imageError !== null ? "profile-image-error" : "profile-image-help"}
                className={
                  imageError !== null
                    ? "text-body-sm text-danger"
                    : "text-body-sm text-secondary"
                }
              >
                {imageError ?? "Use a public http or https image. Leave blank to remove it."}
              </p>
            </div>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="mt-6 h-11 rounded-sm bg-action-primary text-button text-action-foreground hover:bg-action-primary-hover"
          >
            {saving ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Saving…
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </form>
      </section>

      <section
        aria-labelledby="account-details-title"
        className="mt-6 max-w-3xl rounded-sm border border-default bg-surface p-5 sm:p-7"
      >
        <h2
          id="account-details-title"
          className="font-heading text-h4 font-semibold"
        >
          Account details
        </h2>
        <p className="mt-2 text-body-sm text-secondary">
          Email and account type can’t be changed here.
        </p>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-meta text-secondary">Email</dt>
            <dd className="mt-1 break-words text-body text-foreground">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="text-meta text-secondary">Account type</dt>
            <dd className="mt-1 text-body text-foreground">{role}</dd>
          </div>
        </dl>
      </section>

      <nav aria-label="Account links" className="mt-8 flex flex-wrap gap-3">
        {(user.role === "buyer" || user.role === "seller") && (
          <>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-sm border-strong bg-raised text-button text-foreground hover:bg-inset"
            >
              <Link href="/orders">
                Your orders
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-sm border-strong bg-raised text-button text-foreground hover:bg-inset"
            >
              <Link href="/cart">
                Shopping cart
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </>
        )}
        {user.role === "seller" && (
          <Button
            asChild
            className="h-11 rounded-sm bg-action-primary text-button text-action-foreground hover:bg-action-primary-hover"
          >
            <Link href="/dashboard/seller">
              Seller dashboard
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        )}
        {user.role === "admin" && (
          <Button
            asChild
            className="h-11 rounded-sm bg-action-primary text-button text-action-foreground hover:bg-action-primary-hover"
          >
            <Link href="/dashboard/admin">
              Admin console
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        )}
      </nav>
    </main>
  );
}
