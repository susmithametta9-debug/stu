/**
 * DECK EDITOR
 * ===========
 * Add cards one at a time or paste many at once ("front :: back" per line),
 * and edit or delete existing cards.
 */
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { formatDue } from "@/lib/dates";
import { keys, refresh } from "@/lib/queries";
import type { DeckSummary, FlashCard } from "@shared/models";
import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function DeckEditor({ deck, onBack }: { deck: DeckSummary; onBack: () => void }) {
  const { data: cards = [] } = useQuery({
    queryKey: keys.deckCards(deck.id),
    queryFn: () => api.get<FlashCard[]>(`/flashcards/decks/${deck.id}/cards`),
  });
  const refreshCards = () => refresh(keys.deckCards(deck.id), keys.decks);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={onBack}>
        ← Decks
      </Button>
      <h2 className="font-serif text-2xl font-medium tracking-wide">{deck.title}</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <AddOneCard deckId={deck.id} onAdded={refreshCards} />
        <BulkAdd deckId={deck.id} onAdded={refreshCards} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{cards.length} cards</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {cards.map(card => (
            <div key={card.id} className="grid grid-cols-[1fr_1fr_110px_32px] items-center gap-2">
              <Input
                defaultValue={card.front}
                onBlur={e => e.target.value.trim() && api.patch(`/flashcards/cards/${card.id}`, { front: e.target.value })}
              />
              <Input
                defaultValue={card.back}
                onBlur={e => e.target.value.trim() && api.patch(`/flashcards/cards/${card.id}`, { back: e.target.value })}
              />
              <span className="text-xs text-muted-foreground" title="Next review">
                {formatDue(card.dueAt)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete card"
                onClick={async () => {
                  await api.del(`/flashcards/cards/${card.id}`);
                  await refreshCards();
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function AddOneCard({ deckId, onAdded }: { deckId: number; onAdded: () => void }) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const add = async () => {
    try {
      await api.post(`/flashcards/decks/${deckId}/cards`, { front, back });
      setFront("");
      setBack("");
      onAdded();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Add a card</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-2"
          onSubmit={e => {
            e.preventDefault();
            add();
          }}
        >
          <Textarea value={front} onChange={e => setFront(e.target.value)} placeholder="Front (question)" rows={2} />
          <Textarea value={back} onChange={e => setBack(e.target.value)} placeholder="Back (answer)" rows={2} />
          <Button type="submit">Add card</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function BulkAdd({ deckId, onAdded }: { deckId: number; onAdded: () => void }) {
  const [text, setText] = useState("");
  const add = async () => {
    try {
      const created = await api.post<FlashCard[]>(`/flashcards/decks/${deckId}/cards`, { bulkText: text });
      toast.success(`Added ${created.length} cards`);
      setText("");
      onAdded();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Paste many</CardTitle>
        <CardDescription>One card per line: front :: back (a tab also works, so you can paste from a spreadsheet).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Textarea
          value={text}
          onChange={e => setText(e.target.value)}
          rows={5}
          placeholder={"E[X] :: sum of x times P(X = x)\nVar(X) :: E[X^2] - (E[X])^2"}
        />
        <Button onClick={add} disabled={!text.trim()}>
          Add all
        </Button>
      </CardContent>
    </Card>
  );
}
