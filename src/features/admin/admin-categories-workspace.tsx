"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createAdminCategory, getAdminCategories, updateAdminCategory } from "@/lib/api/admin";
import type { AdminCategory } from "@/types/admin";

export function AdminCategoriesWorkspace() {
  const [items, setItems] = useState<AdminCategory[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      void getAdminCategories({ q: query.trim(), page, limit: 50 }, { signal: controller.signal })
        .then((result) => { setItems(result.data); setTotalPages(result.meta.totalPages); setError(null); })
        .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load categories."); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, query ? 220 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [page, query, reload]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const slug = String(form.get("slug") ?? "").trim().toLowerCase();
    const description = String(form.get("description") ?? "").trim();
    if (!name || !slug) return;
    setSaving(true);
    try {
      if (editing) {
        await updateAdminCategory(editing, { name, slug, description, reason: "Updated in category management" });
        toast.success("Category updated.");
      } else {
        await createAdminCategory({ name, slug, description, active: true });
        toast.success("Category created.");
      }
      setEditing(null);
      setReload((value) => value + 1);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Category could not be saved."); }
    finally { setSaving(false); }
  }

  async function setActive(category: AdminCategory) {
    try {
      const updated = await updateAdminCategory(category.id, { active: !category.active, reason: category.active ? "Paused in category management" : "Reactivated in category management" });
      setItems((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated, productCount: item.productCount } : item));
      toast.success(updated.active ? "Category activated." : "Category paused.");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Category status could not be changed."); }
  }

  const selected = items.find((item) => item.id === editing);
  return <main id="main-content" className="container-page py-10 sm:py-14">
    <p className="text-body-sm text-secondary">Admin console</p>
    <h1 className="mt-2 font-heading text-display-l font-bold">Categories</h1>
    <p className="mt-3 max-w-measure text-body text-secondary">Manage the categories sellers can choose and buyers can browse.</p>
    <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(15rem,0.75fr)_1.25fr]">
      <form onSubmit={(event) => void save(event)} className="h-fit rounded-md border border-default bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-h3 font-semibold">{selected ? "Edit category" : "Create category"}</h2>
        <label className="mt-5 grid gap-2 text-label font-medium" htmlFor="admin-category-name">Name<Input id="admin-category-name" name="name" required minLength={2} maxLength={60} defaultValue={selected?.name ?? ""} key={`name-${selected?.id ?? "new"}-${selected?.name ?? ""}`} /></label>
        <label className="mt-4 grid gap-2 text-label font-medium" htmlFor="admin-category-slug">Slug<Input id="admin-category-slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={2} maxLength={60} defaultValue={selected?.slug ?? ""} key={`slug-${selected?.id ?? "new"}-${selected?.slug ?? ""}`} /></label>
        <label className="mt-4 grid gap-2 text-label font-medium" htmlFor="admin-category-description">Description<textarea id="admin-category-description" name="description" maxLength={500} defaultValue={selected?.description ?? ""} key={`description-${selected?.id ?? "new"}-${selected?.description ?? ""}`} className="min-h-24 rounded-sm border border-strong bg-inset px-3 py-2 text-body-sm" /></label>
        <div className="mt-5 flex flex-wrap gap-2"><Button disabled={saving} type="submit">{saving ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Plus className="size-4" />}{selected ? "Save changes" : "Create category"}</Button>{selected && <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>}</div>
        <p className="mt-3 text-meta text-secondary">Names and slugs are checked for duplicates by the server.</p>
      </form>
      <section aria-labelledby="category-list-heading" className="min-w-0 rounded-md border border-default bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-meta text-secondary">Existing records</p><h2 id="category-list-heading" className="mt-1 font-heading text-h3 font-semibold">Category list</h2></div><span className="text-meta text-secondary">{items.length} shown</span></div>
        <label className="relative mt-5 block"><span className="sr-only">Search categories</span><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-secondary" /><Input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search names and slugs" className="pl-9" /></label>
        {loading ? <p role="status" className="flex items-center gap-2 py-8 text-body-sm text-secondary"><LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />Searching categories…</p> : error ? <p role="alert" className="py-6 text-body-sm text-danger">{error}</p> : items.length === 0 ? <p role="status" className="py-8 text-body-sm text-secondary">No categories match this search.</p> : <ul className="mt-4 divide-y divide-subtle">{items.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{item.name}</h3><span className={`rounded-full px-2 py-0.5 text-meta ${item.active ? "bg-success-bg text-success" : "bg-raised text-secondary"}`}>{item.active ? "Active" : "Paused"}</span></div><p className="mt-1 truncate text-meta text-secondary">/{item.slug}{item.productCount !== undefined ? ` · ${item.productCount} products` : ""}</p></div><div className="flex shrink-0 gap-2"><Button type="button" size="sm" variant="outline" onClick={() => setEditing(item.id)}>Edit</Button><Button type="button" size="sm" variant="ghost" onClick={() => void setActive(item)}>{item.active ? "Pause" : "Activate"}</Button></div></li>)}</ul>}
        {!loading && !error && totalPages > 1 && <div className="mt-4 flex items-center justify-between border-t border-subtle pt-4"><p className="text-meta text-secondary">Page {page} of {totalPages}</p><div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button type="button" size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>}
      </section>
    </section>
  </main>;
}
