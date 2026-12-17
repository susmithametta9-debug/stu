/**
 * NOTES
 * =====
 * Three columns:  notebooks | notes in that notebook | editor
 * Open a specific note from search with /notes?note=ID.
 */
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { keys, refresh, useAllNotes, useNotebooks } from "@/lib/queries";
import Enso from "@/components/art/Enso";
import { notebookColor } from "@/lib/courseColors";
import { cn } from "@/lib/utils";
import type { Note } from "@shared/models";
import { format } from "date-fns";
import { NotebookPen, Pin, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import NoteEditor from "./NoteEditor";

export default function NotesPage() {
  const { data: notebooks = [] } = useNotebooks();
  const { data: allNotes = [] } = useAllNotes();
  const [, navigate] = useLocation();
  const openNoteId = Number(new URLSearchParams(useSearch()).get("note")) || null;
  const [notebookId, setNotebookId] = useState<number | null>(null);
  const [filter, setFilter] = useState("");

  // Opening a note by URL also selects its notebook.
  const openNote = allNotes.find(n => n.id === openNoteId) ?? null;
  useEffect(() => {
    if (openNote) setNotebookId(openNote.notebookId);
  }, [openNote?.id]);

  const activeNotebookId = notebookId ?? notebooks[0]?.id ?? null;
  const notes = allNotes
    .filter(n => n.notebookId === activeNotebookId)
    .filter(n => !filter || `${n.title} ${n.content}`.toLowerCase().includes(filter.toLowerCase()));

  const selectNote = (note: Note | null) => navigate(note ? `/notes?note=${note.id}` : "/notes");

  const newNotebook = async () => {
    const title = prompt("Notebook name (e.g. CIS 2033):");
    if (!title?.trim()) return;
    const created = await api.post<{ id: number }>("/notebooks", { title });
    await refresh(keys.notebooks);
    setNotebookId(created.id);
  };

  const deleteNotebook = async (id: number, title: string) => {
    if (!confirm(`Delete the notebook "${title}" and all its notes?`)) return;
    await api.del(`/notebooks/${id}`);
    await refresh(keys.notebooks, keys.notes);
    setNotebookId(null);
    selectNote(null);
  };

  const newNote = async () => {
    if (!activeNotebookId) return;
    const created = await api.post<Note>("/notes", { notebookId: activeNotebookId, title: "Untitled", content: "" });
    await refresh(keys.notes, keys.notebooks);
    selectNote(created);
  };

  if (notebooks.length === 0) {
    return (
      <EmptyState icon={NotebookPen} title="No notebooks yet">
        <p>Notebooks keep notes organised, e.g. one per course.</p>
        <Button className="mt-4" onClick={newNotebook}>
          <Plus className="h-4 w-4" /> New notebook
        </Button>
      </EmptyState>
    );
  }

  return (
    <Card className="grid h-[calc(100vh-8rem)] grid-cols-[200px_260px_1fr] gap-0 overflow-hidden rounded-[22px] py-0">
      {/* Column 1: notebooks */}
      <div className="flex flex-col border-r bg-muted/30">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[10.5px] font-medium uppercase tracking-[0.22em] text-muted-foreground">Notebooks</span>
          <Button variant="ghost" size="icon" onClick={newNotebook} aria-label="New notebook">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-2">
          {notebooks.map(nb => (
            <div
              key={nb.id}
              onClick={() => {
                setNotebookId(nb.id);
                selectNote(null);
              }}
              className={cn(
                "group flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm",
                nb.id === activeNotebookId ? "bg-accent font-medium" : "hover:bg-muted"
              )}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: notebookColor(nb) }} />
              <span className="flex-1 truncate">{nb.title}</span>
              <span className="text-xs text-muted-foreground group-hover:hidden">{nb.noteCount}</span>
              <button
                className="hidden group-hover:block"
                onClick={e => {
                  e.stopPropagation();
                  deleteNotebook(nb.id, nb.title);
                }}
                aria-label="Delete notebook"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Column 2: notes in the notebook */}
      <div className="flex flex-col border-r">
        <div className="flex gap-1 p-2">
          <Input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter notes" className="h-8" />
          <Button size="icon" className="h-8 w-8" onClick={newNote} aria-label="New note">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {notes.map(note => (
            <button
              key={note.id}
              onClick={() => selectNote(note)}
              className={cn(
                "block w-full border-b border-border/50 px-4 py-3 text-left transition-colors",
                note.id === openNoteId ? "bg-secondary/70" : "hover:bg-muted/50"
              )}
            >
              <p className="flex items-center gap-1 truncate font-serif text-[15px] font-medium">
                {note.isPinned === 1 && <Pin className="h-3 w-3 shrink-0" />}
                {note.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {format(new Date(note.updatedAt), "MMM d")} · {(note.content ?? "").replace(/<[^>]+>/g, " ").slice(0, 60)}
              </p>
            </button>
          ))}
          {notes.length === 0 && <p className="p-4 text-sm text-muted-foreground">No notes here yet.</p>}
        </div>
      </div>

      {/* Column 3: editor. `key` remounts it per note so drafts never mix. */}
      <div className="min-w-0">
        {openNote ? (
          <NoteEditor key={openNote.id} note={openNote} onDeleted={() => selectNote(null)} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Enso className="h-14 w-14 opacity-60" />
            <p className="mt-4 font-serif text-lg">A blank page</p>
            <p className="mt-1 text-sm text-muted-foreground">Pick a note, or start a new one.</p>
          </div>
        )}
      </div>
    </Card>
  );
}
