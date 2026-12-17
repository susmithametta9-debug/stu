/**
 * FLASHCARDS
 * ==========
 * Three views on one page:
 *   decks   (default)  every deck with how many cards are due
 *   review  ?review=ID ./ReviewSession.tsx
 *   edit    ?deck=ID   ./DeckEditor.tsx
 * The view lives in the URL so the browser back button works.
 */
import { useDialogs } from "@/components/common/Dialogs";
import CourseSelect from "@/components/common/CourseSelect";
import CourseTag from "@/components/common/CourseTag";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { keys, refresh, useDecks } from "@/lib/queries";
import { Layers, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation, useSearch } from "wouter";
import DeckEditor from "./DeckEditor";
import ReviewSession from "./ReviewSession";

export default function FlashcardsPage() {
  const dialogs = useDialogs();
  const { data: decks = [] } = useDecks();
  const params = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const reviewId = Number(params.get("review")) || null;
  const editId = Number(params.get("deck")) || null;
  const backToDecks = () => navigate("/flashcards");

  if (reviewId) return <ReviewSession deckId={reviewId} onExit={backToDecks} />;
  const editing = decks.find(d => d.id === editId);
  if (editing) return <DeckEditor deck={editing} onBack={backToDecks} />;

  const totalDue = decks.reduce((t, d) => t + d.dueCount, 0);

  return (
    <div>
      <PageHeader
        title="Flashcards"
        description={totalDue > 0 ? `${totalDue} card${totalDue === 1 ? "" : "s"} ready for review.` : "Spaced repetition: each card returns just before you'd forget it."}
      />
      <NewDeckForm />
      {decks.length === 0 ? (
        <EmptyState icon={Layers} title="No decks yet">
          Name a deck above, then paste in your terms. Cards come back right before you'd forget them.
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map(deck => (
            // Each deck is drawn as a small stack of paper cards.
            <div key={deck.id} className="relative pb-2">
              <div className="absolute inset-x-4 bottom-0 h-full rounded-[22px] bg-card/60 ring-1 ring-border/50" aria-hidden />
              <div className="absolute inset-x-2 bottom-1 h-full rounded-[22px] bg-card/80 ring-1 ring-border/60" aria-hidden />
              <div className="relative rounded-[22px] bg-card p-6 shadow-[var(--shadow-soft)] ring-1 ring-border/70 transition-transform duration-300 hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-serif text-lg font-medium">{deck.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <CourseTag courseId={deck.courseId} />
                      <span>{deck.cardCount} cards</span>
                    </div>
                  </div>
                  {deck.dueCount > 0 ? (
                    <span className="text-right">
                      <span className="block font-serif text-2xl leading-none text-shu">{deck.dueCount}</span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">due</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">all reviewed</span>
                  )}
                </div>
                <div className="mt-5 flex gap-2">
                  <Button
                    className="flex-1 rounded-full"
                    disabled={deck.dueCount === 0}
                    onClick={() => navigate(`/flashcards?review=${deck.id}`)}
                  >
                    Review
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-full" aria-label="Edit deck" onClick={() => navigate(`/flashcards?deck=${deck.id}`)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Delete deck"
                    onClick={async () => {
                      if (!(await dialogs.confirm({ title: `Delete “${deck.title}”?`, description: `Its ${deck.cardCount} cards and their review history go with it.`, danger: true }))) return;
                      await api.del(`/flashcards/decks/${deck.id}`);
                      await refresh(keys.decks);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NewDeckForm() {
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState<number | null>(null);
  const create = async () => {
    try {
      await api.post("/flashcards/decks", { title, courseId });
      setTitle("");
      await refresh(keys.decks);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <form
      className="surface mb-8 grid items-center gap-1.5 p-2 sm:grid-cols-[1fr_220px_auto]"
      onSubmit={e => {
        e.preventDefault();
        create();
      }}
    >
      <Input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Name a new deck, e.g. Midterm 2 formulas"
        className="h-10 border-0 bg-transparent text-[15px] shadow-none focus-visible:ring-0 dark:bg-transparent"
      />
      <CourseSelect
        value={courseId}
        onChange={setCourseId}
        allowNone
        className="h-9 border-0 bg-muted/60 text-[13px] shadow-none dark:bg-muted/60"
      />
      <Button type="submit" className="h-9 rounded-xl px-5" disabled={!title.trim()}>
        Create deck
      </Button>
    </form>
  );
}
