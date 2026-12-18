/**
 * NOTES
 * =====
 * Three columns:  notebooks | notes in that notebook | editor
 * Open a specific note from search with /notes?note=ID.
 *
 * Notebooks are named (and colored) in the app's own dialog, see
 * components/common/Dialogs.tsx.
 */
import { useDialogs } from "@/components/common/Dialogs";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import Enso from "@/components/art/Enso";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { COURSE_PALETTE, notebookColor } from "@/lib/courseColors";
import { keys, refresh, useAllNotes, useNotebooks, type NotebookWithCount } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { Note } from "@shared/models";
import { format, isThisYear, isToday } from "date-fns";
import { Maximize2, Minimize2, NotebookPen, Pencil, Pin, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useLocation, useSearch } from "wouter";
import NoteEditor from "./NoteEditor";

export default function NotesPage() {
  const dialogs = useDialogs();
  const { data: notebooks = [], isLoading } = useNotebooks();
  const { data: allNotes = [] } = useAllNotes();
  const [, navigate] = useLocation();
  const openNoteId = Number(new URLSearchParams(useSearch()).get("note")) || null;
  const [notebookId, setNotebookId] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  // Full screen: the editor takes over the whole window; Esc brings the columns back.
  const [full, setFull] = useState(false);
  // Full screen also asks the OS for real full screen (hides the title bar and taskbar).
  // Leaving OS full screen (Esc, F11) brings the columns back too.
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    if (!document.fullscreenElement) root.requestFullscreen?.().catch(() => {});
    const onChange = () => !document.fullscreenElement && setFull(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [full]);

  // Opening a note by URL also selects its notebook.
  const openNote = allNotes.find(n => n.id === openNoteId) ?? null;
  useEffect(() => {
    if (openNote) setNotebookId(openNote.notebookId);
  }, [openNote?.id]);

  const activeNotebook = notebooks.find(nb => nb.id === notebookId) ?? notebooks[0] ?? null;
  const notes = allNotes
    .filter(n => n.notebookId === activeNotebook?.id)
    .filter(n => !filter || `${n.title} ${n.content}`.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => (b.isPinned ?? 0) - (a.isPinned ?? 0) || String(b.updatedAt).localeCompare(String(a.updatedAt)));

  const selectNote = (note: Note | null) => navigate(note ? `/notes?note=${note.id}` : "/notes");

  // --- Notebook actions ------------------------------------------------------
  const newNotebook = async () => {
    const answer = await dialogs.ask({
      title: "New notebook",
      description: "One per course works well. You can rename it any time.",
      label: "Name",
      placeholder: "e.g. CIS 2033",
      colors: COURSE_PALETTE,
      initialColor: COURSE_PALETTE[notebooks.length % COURSE_PALETTE.length],
      confirmLabel: "Create notebook",
    });
    if (!answer) return;
    try {
      const created = await api.post<{ id: number }>("/notebooks", { title: answer.text, color: answer.color });
      await refresh(keys.notebooks);
      setNotebookId(created.id);
      selectNote(null);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const editNotebook = async (notebook: NotebookWithCount) => {
    const answer = await dialogs.ask({
      title: "Edit notebook",
      label: "Name",
      initialValue: notebook.title,
      colors: COURSE_PALETTE,
      initialColor: notebookColor(notebook),
    });
    if (!answer) return;
    await api.patch(`/notebooks/${notebook.id}`, { title: answer.text, color: answer.color });
    await refresh(keys.notebooks);
  };

  const deleteNotebook = async (notebook: NotebookWithCount) => {
    const ok = await dialogs.confirm({
      title: `Delete “${notebook.title}”?`,
      description:
        notebook.noteCount > 0
          ? `Its ${notebook.noteCount} note${notebook.noteCount === 1 ? "" : "s"} will be deleted too.`
          : "It's empty, so nothing else is lost.",
      danger: true,
    });
    if (!ok) return;
    await api.del(`/notebooks/${notebook.id}`);
    await refresh(keys.notebooks, keys.notes);
    setNotebookId(null);
    selectNote(null);
  };

  const newNote = async () => {
    if (!activeNotebook) return;
    const created = await api.post<Note>("/notes", { notebookId: activeNotebook.id, title: "Untitled", content: "" });
    await refresh(keys.notes, keys.notebooks);
    selectNote(created);
  };

  // --- Layout ------------------------------------------------------------------
  const header = (
    <PageHeader
      title="Notes"
      description="Write it down once, in your own words. Lines like “term :: definition” can become flashcards."
      actions={
        notebooks.length > 0 && (
          <>
            <Button variant="outline" onClick={() => setFull(true)} title="Full screen (Esc to leave)">
              <Maximize2 /> Full screen
            </Button>
            <Button variant="outline" onClick={newNotebook}>
              <Plus /> New notebook
            </Button>
          </>
        )
      }
    />
  );

  if (isLoading) return header;

  if (notebooks.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={NotebookPen}
          title="No notebooks yet"
          action={
            <Button onClick={newNotebook}>
              <Plus /> Create your first notebook
            </Button>
          }
        >
          Notebooks keep your notes tidy. Most people make one for each course.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      {header}
      <div
        className={cn(
          "surface relative grid overflow-hidden",
          full
            ? "notes-full fixed inset-0 z-50 h-auto grid-cols-1 rounded-none border-0 bg-background pt-6 [&>*:last-child]:mx-auto [&>*:last-child]:w-full [&>*:last-child]:max-w-[880px] [&>*:not(:last-child)]:hidden"
            : "h-[calc(100vh-15.5rem)] min-h-[520px] grid-cols-[210px_280px_1fr]"
        )}
      >
        {/* Column 1: notebooks */}
        <aside className="flex min-h-0 flex-col border-r border-border/60 bg-muted/25">
          <p className="eyebrow px-5 pb-2 pt-5">Notebooks</p>
          <div className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
            {notebooks.map(nb => (
              <NotebookItem
                key={nb.id}
                notebook={nb}
                active={nb.id === activeNotebook?.id}
                onSelect={() => {
                  setNotebookId(nb.id);
                  selectNote(null);
                }}
                onEdit={() => editNotebook(nb)}
                onDelete={() => deleteNotebook(nb)}
              />
            ))}
          </div>
          <button
            onClick={newNotebook}
            className="m-2.5 flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-card/70 hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> New notebook
          </button>
        </aside>

        {/* Column 2: notes in the notebook */}
        <section className="flex min-h-0 flex-col border-r border-border/60">
          <div className="flex items-center gap-2 px-3.5 pb-2 pt-3.5">
            <label className="flex h-9 flex-1 items-center gap-2 rounded-full bg-muted/50 px-3.5 text-sm text-muted-foreground focus-within:ring-1 focus-within:ring-ring/50">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <input
                value={filter}
                onChange={e => setFilter(e.target.value)}
                placeholder={`Search ${activeNotebook?.title ?? "notes"}`}
                className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground/70"
              />
            </label>
            <Button size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={newNote} aria-label="New note" title="New note">
              <Plus />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto px-2 pb-3">
            {notes.map(note => (
              <NoteItem key={note.id} note={note} active={note.id === openNoteId} onClick={() => selectNote(note)} />
            ))}
            {notes.length === 0 && (
              <div className="px-4 py-10 text-center">
                <p className="font-serif text-[15px]">{filter ? "No matches" : "Nothing written yet"}</p>
                {!filter && (
                  <button onClick={newNote} className="mt-2 text-[13px] text-primary underline-offset-4 hover:underline">
                    Start the first note
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Column 3: editor. `key` remounts it per note so drafts never mix. */}
        <section className="min-h-0 min-w-0 bg-card/40">
          {openNote ? (
            <NoteEditor key={openNote.id} note={openNote} onDeleted={() => selectNote(null)} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
              <Enso className="h-16 w-16 opacity-40" />
              <p className="mt-5 font-serif text-xl">A blank page</p>
              <p className="mt-1.5 text-sm text-muted-foreground">Pick a note on the left, or begin a new one.</p>
              <Button variant="outline" className="mt-5" onClick={newNote}>
                <Pencil /> New note
              </Button>
            </div>
          )}
        </section>
      </div>
      {full && (
        <Button
          variant="outline"
          size="icon"
          className="glow-soft fixed bottom-5 right-5 z-[60] h-10 w-10 rounded-full bg-card/90 backdrop-blur"
          onClick={() => setFull(false)}
          aria-label="Leave full screen"
          title="Leave full screen (Esc)"
        >
          <Minimize2 />
        </Button>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// List items
// ---------------------------------------------------------------------------

function NotebookItem({
  notebook,
  active,
  onSelect,
  onEdit,
  onDelete,
}: {
  notebook: NotebookWithCount;
  active: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={e => e.key === "Enter" && onSelect()}
      onDoubleClick={onEdit}
      className={cn(
        "group relative flex cursor-pointer items-center gap-2.5 rounded-xl py-2 pl-3 pr-2 text-[13.5px] transition-colors duration-200",
        active ? "bg-card text-foreground shadow-[0_1px_2px_hsl(var(--foreground)/0.06)]" : "text-foreground/75 hover:bg-card/60"
      )}
    >
      {/* the notebook's spine, in its color */}
      <span className="h-4 w-[3px] shrink-0 rounded-full" style={{ backgroundColor: notebookColor(notebook) }} />
      <span className={cn("flex-1 truncate", active && "font-medium")}>{notebook.title}</span>
      <span className="text-[11px] tabular-nums text-muted-foreground group-hover:hidden">{notebook.noteCount}</span>
      <span className="hidden items-center group-hover:flex">
        <IconAction label="Rename notebook" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" />
        </IconAction>
        <IconAction label="Delete notebook" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" />
        </IconAction>
      </span>
    </div>
  );
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={e => {
        e.stopPropagation();
        onClick();
      }}
      className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {children}
    </button>
  );
}

function NoteItem({ note, active, onClick }: { note: Note; active: boolean; onClick: () => void }) {
  const updated = new Date(note.updatedAt);
  const when = isToday(updated) ? format(updated, "h:mm a") : format(updated, isThisYear(updated) ? "MMM d" : "MMM d, yyyy");
  const preview = (note.content ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

  return (
    <button
      onClick={onClick}
      className={cn(
        "mb-0.5 block w-full rounded-xl px-3.5 py-3 text-left transition-colors duration-200",
        active ? "bg-secondary/80" : "hover:bg-muted/50"
      )}
    >
      <p className="flex items-center gap-1.5 font-serif text-[15px] font-medium leading-snug">
        {note.isPinned === 1 && <Pin className="h-3 w-3 shrink-0 text-shu" />}
        <span className="truncate">{note.title || "Untitled"}</span>
      </p>
      <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
        <span className="text-foreground/60">{when}</span>
        {preview && <> · {preview}</>}
      </p>
    </button>
  );
}
