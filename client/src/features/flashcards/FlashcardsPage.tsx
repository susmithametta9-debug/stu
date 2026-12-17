/**
 * FLASHCARDS
 * ==========
 * Three views on one page:
 *   decks   (default)  every deck with how many cards are due
 *   review  ?review=ID ./ReviewSession.tsx
 *   edit    ?deck=ID   ./DeckEditor.tsx
 * The view lives in the URL so the browser back button works.
 */
import CourseSelect from "@/components/common/CourseSelect";
import CourseTag from "@/components/common/CourseTag";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
        description={`Spaced repetition: cards come back right before you'd forget them. ${totalDue} due now.`}
      />
      <NewDeckForm />
      {decks.length === 0 ? (
        <EmptyState icon={Layers} title="No decks yet">
          Make a deck per course or per exam, then paste in your terms.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map(deck => (
            <Card key={deck.id}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{deck.title}</p>
                    <CourseTag courseId={deck.courseId} />
                  </div>
                  {deck.dueCount > 0 && <Badge>{deck.dueCount} due</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{deck.cardCount} cards</p>
                <div className="flex gap-2">
                  <Button className="flex-1" disabled={deck.dueCount === 0} onClick={() => navigate(`/flashcards?review=${deck.id}`)}>
                    Review
                  </Button>
                  <Button variant="secondary" size="icon" aria-label="Edit deck" onClick={() => navigate(`/flashcards?deck=${deck.id}`)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete deck"
                    onClick={async () => {
                      if (!confirm(`Delete "${deck.title}" and its ${deck.cardCount} cards?`)) return;
                      await api.del(`/flashcards/decks/${deck.id}`);
                      await refresh(keys.decks);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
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
      className="mb-6 grid gap-2 sm:grid-cols-[1fr_240px_auto]"
      onSubmit={e => {
        e.preventDefault();
        create();
      }}
    >
      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="New deck, e.g. Midterm 2 formulas" />
      <CourseSelect value={courseId} onChange={setCourseId} allowNone />
      <Button type="submit">Create deck</Button>
    </form>
  );
}
