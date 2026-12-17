/**
 * NOTE EDITOR
 * ===========
 * Title + rich text, saved automatically as you type.
 * "Make flashcards" turns lines written as  term :: definition  into cards.
 */
import { useDialogs } from "@/components/common/Dialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { keys, refresh, useDecks } from "@/lib/queries";
import type { Note } from "@shared/models";
import { parseCardLines } from "@shared/spacedRepetition";
import { format } from "date-fns";
import { Layers, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import RichTextEditor from "./RichTextEditor";
import { useAutosave } from "./useAutosave";

export default function NoteEditor({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const dialogs = useDialogs();
  const [title, setTitle] = useState(note.title);
  const [content, setContentRaw] = useState(note.content ?? "");
  // The editor writes an empty note as "<p></p>"; keep it "" so opening isn't an edit.
  const setContent = (html: string) => setContentRaw(html === "<p></p>" ? "" : html);
  const { data: decks = [] } = useDecks();

  const status = useAutosave({ title, content }, async draft => {
    await api.patch(`/notes/${note.id}`, { title: draft.title.trim() || "Untitled", content: draft.content });
    await refresh(keys.notes, keys.notebooks);
  });

  const togglePin = async () => {
    await api.patch(`/notes/${note.id}`, { isPinned: note.isPinned !== 1 });
    await refresh(keys.notes);
  };

  const remove = async () => {
    if (!(await dialogs.confirm({ title: `Delete “${title || "Untitled"}”?`, description: "This note will be gone for good.", danger: true }))) return;
    await api.del(`/notes/${note.id}`);
    await refresh(keys.notes, keys.notebooks);
    onDeleted();
  };

  const makeFlashcards = async () => {
    const text = htmlToLines(content);
    const cards = parseCardLines(text);
    if (cards.length === 0) {
      toast.info('Write lines like "term :: definition" in the note first.');
      return;
    }
    const deck =
      decks.find(d => d.title === title) ?? (await api.post<{ id: number }>("/flashcards/decks", { title: title || "Note cards" }));
    await api.post(`/flashcards/decks/${deck.id}/cards`, { bulkText: text });
    await refresh(keys.decks);
    toast.success(`Added ${cards.length} flashcards to "${title}"`);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 px-7 pb-1 pt-5">
        <Input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Untitled"
          aria-label="Note title"
          className="h-auto border-0 bg-transparent px-0 font-serif text-[1.75rem] font-medium tracking-wide shadow-none focus-visible:ring-0 md:text-[1.75rem] dark:bg-transparent"
        />
        <span className="mr-2 whitespace-nowrap text-[11.5px] text-muted-foreground/80">
          {status === "saving" ? "Saving…" : status === "error" ? "Not saved!" : `Saved ${format(new Date(note.updatedAt), "MMM d, h:mm a")}`}
        </span>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={makeFlashcards} title="Make flashcards from 'term :: definition' lines">
          <Layers className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={togglePin} title={note.isPinned ? "Unpin" : "Pin to top"} aria-label={note.isPinned ? "Unpin" : "Pin to top"}>
          {note.isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={remove} title="Delete note" aria-label="Delete note">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <RichTextEditor content={content} onChange={setContent} placeholder="Start writing..." />
      </div>
    </div>
  );
}

/** Rich text HTML -> plain lines (one per paragraph / list item). */
function htmlToLines(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return [...doc.body.querySelectorAll("p, li, h1, h2, h3")].map(el => el.textContent ?? "").join("\n");
}
