"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowUpRight, Check, LoaderCircle, RotateCw, Store } from "lucide-react";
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
  const [saved, setSaved] = useState(false);
  const role = ROLE_LABELS[user.role];
  const reduceMotion = useReducedMotion() ?? false;
  const tiltXValue = useMotionValue(0);
  const tiltYValue = useMotionValue(0);
  const rotateX = useSpring(tiltXValue, { stiffness: 180, damping: 22, mass: 0.55 });
  const rotateY = useSpring(tiltYValue, { stiffness: 180, damping: 22, mass: 0.55 });
  let previewImage: string | null = null;
  try {
    const parsed = new URL(image.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") previewImage = image.trim();
  } catch {
    previewImage = null;
  }

  function handlePreviewPointer(event: React.PointerEvent<HTMLElement>) {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    tiltXValue.set(-y * 7);
    tiltYValue.set(x * 7);
  }

  function resetPreviewTilt() {
    tiltXValue.set(0);
    tiltYValue.set(0);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameError(null);
    setImageError(null);
    setSaveError(null);
    setSaved(false);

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
      setSaved(true);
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
    <main id="main-content" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header>
        <h1 className="font-heading text-2xl font-bold tracking-[-0.025em] text-[var(--foreground)] sm:text-3xl">
          Your profile
        </h1>
        <p className="mt-2 text-sm text-secondary">
          Update the name and image shown on your PixelMart account.
        </p>
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-5">
      <section
        aria-labelledby="profile-editor-title"
        className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-5"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] pb-4">
          <ProfileAvatar
            image={previewImage}
            name={name.trim() || "Studio"}
            className="size-12 rounded-xl border-2 border-[#102235] bg-[#5C1E22] text-sm text-[#E4CCA0]"
          />
          <div className="min-w-0">
            <h2 className="truncate font-heading text-h3 font-semibold">
              {name.trim() || "Your name"}
            </h2>
              <p className="mt-1 truncate text-xs text-[#BA8F84]">
              {user.email}
            </p>
          </div>
        </div>

        <form noValidate onSubmit={(event) => void handleSave(event)} className="pt-4">
          <h2
            id="profile-editor-title"
            className="font-heading text-base font-semibold text-[var(--foreground)]"
          >
            Personal details
          </h2>

          {saveError !== null && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-danger-border bg-danger-bg/70 px-3 py-2.5 text-xs text-danger"
            >
              {saveError}
            </p>
          )}

          <div className="mt-4 space-y-4">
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
                onChange={(event) => { setName(event.currentTarget.value); setSaved(false); setNameError(null); }}
                className="h-10 rounded-lg border border-[var(--border)] bg-[#0D1C2C] text-sm text-[#E4CCA0] placeholder:text-[#BA8F84]/60 focus:border-[#D4B67B] focus-visible:ring-1 focus-visible:ring-[#D4B67B]/40"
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
                onChange={(event) => { setImage(event.currentTarget.value); setSaved(false); setImageError(null); }}
                className="h-10 rounded-lg border border-[var(--border)] bg-[#0D1C2C] text-sm text-[#E4CCA0] placeholder:text-[#BA8F84]/60 focus:border-[#D4B67B] focus-visible:ring-1 focus-visible:ring-[#D4B67B]/40"
              />
              <p
                id={imageError !== null ? "profile-image-error" : "profile-image-help"}
                className={
                  imageError !== null
                    ? "text-body-sm text-danger"
                    : "text-xs text-[#BA8F84]"
                }
              >
                {imageError ?? "Use a public http or https image. Leave blank to remove it."}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving} className="h-9 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] px-4 text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B]">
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
          {saved && <p role="status" className="inline-flex items-center gap-1.5 text-xs text-[#D4B67B]"><Check aria-hidden="true" className="size-3.5" /> Changes saved</p>}
          </div>
        </form>
      </section>

      <section
        aria-labelledby="account-details-title"
        className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-5"
      >
        <h2
          id="account-details-title"
          className="font-heading text-base font-semibold text-[var(--foreground)]"
        >
          Account details
        </h2>
        <p className="mt-1.5 text-xs text-[#BA8F84]">
          Email and account type can’t be changed here.
        </p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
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

      </div>

      <aside aria-label={user.role === "seller" ? "Seller storefront preview" : "Profile preview"}>
        <motion.article
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          onPointerMove={handlePreviewPointer}
          onPointerLeave={resetPreviewTilt}
          className="profile-preview-card overflow-hidden rounded-xl border border-[var(--border-gold)]/40 pm-dark-chrome bg-[#102235]/90 p-4 shadow-[0_16px_36px_rgba(3,12,8,0.25)]"
        >
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#D7A89C]">
            <Store aria-hidden="true" className="size-4 text-[#D4B67B]" />
            {user.role === "seller" ? "Seller Storefront Preview" : "Profile preview"}
          </div>
          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[linear-gradient(135deg,rgba(92,30,34,0.42),rgba(15,33,23,0.6)_55%,rgba(16,34,53,0.9))] p-4">
            <ProfileAvatar
              image={previewImage}
              name={name.trim() || "Studio"}
              className="size-14 rounded-2xl border-2 border-[#102235] bg-[#5C1E22] text-lg text-[#E4CCA0] shadow-[0_8px_20px_rgba(3,12,8,0.3)]"
            />
            <h2 className="mt-3 break-words font-heading text-xl font-semibold text-[var(--foreground)]">
              {name.trim() || "Your store"}
            </h2>
            <p className="mt-1 text-xs text-[#BA8F84]">Independent creator on PixelMart</p>
          </div>
          <div className="mt-3 rounded-lg border border-[var(--border)] bg-[#0D1C2C]/80 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#BA8F84]">Profile image URL</p>
            <p className="mt-1 break-all text-xs text-[#D7A89C]">{image.trim() || "No image URL added"}</p>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-[#BA8F84]">This preview updates as you edit your profile. The image falls back to initials if it is blank or unavailable.</p>
        </motion.article>
      </aside>
      </div>

      <nav aria-label="Account links" className="mt-5 flex flex-wrap gap-2">
        {(user.role === "buyer" || user.role === "seller") && (
          <>
            <Button
              asChild
              variant="outline"
              className="pm-dark-chrome h-9 rounded-lg border border-[var(--border)] bg-[#102235]/80 px-3 text-xs text-[var(--foreground)] hover:border-[var(--border-gold)] hover:bg-[#162E47]"
            >
              <Link href="/orders">
                Your orders
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="pm-dark-chrome h-9 rounded-lg border border-[var(--border)] bg-[#102235]/80 px-3 text-xs text-[var(--foreground)] hover:border-[var(--border-gold)] hover:bg-[#162E47]"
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
            className="h-9 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] px-3 text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B]"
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
            className="h-9 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] px-3 text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B]"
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
