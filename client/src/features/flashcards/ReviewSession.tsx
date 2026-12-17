/**
 * REVIEW SESSION
 * ==============
 * Shows due cards one at a time.
 *   Space          reveal the answer
 *   1 / 2 / 3 / 4  again / hard / good / easy
 * Each rating is sent to the server, which schedules the next review
 * (shared/spacedRepetition.ts). Cards rated "again" come back this session.
 */
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { keys, refresh } from "@/lib/queries";
import type { FlashCard } from "@shared/models";
import { describeInterval, type ReviewRating } from "@shared/spacedRepetition";
import { useQuery } from "@tanstack/react-query";
import { PartyPopper } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const BUTTONS: { rating: ReviewRating; label: string; key: string; variant: "destructive" | "secondary" | "default" | "outline" }[] = [
  { rating: "again", label: "Again", key: "1", variant: "destructive" },
  { rating: "hard", label: "Hard", key: "2", variant: "secondary" },
  { rating: "good", label: "Good", key: "3", variant: "default" },
  { rating: "easy", label: "Easy", key: "4", variant: "outline" },
];

export default function ReviewSession({ deckId, onExit }: { deckId: number; onExit: () => void }) {
  const { data: initialQueue, isLoading } = useQuery({
    queryKey: ["review", deckId],
    queryFn: () => api.get<FlashCard[]>(`/flashcards/decks/${deckId}/due`),
    staleTime: Infinity, // freeze the queue for this session
  });
  const [queue, setQueue] = useState<FlashCard[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  useEffect(() => {
    if (initialQueue && queue === null) setQueue(initialQueue);
  }, [initialQueue, queue]);

  const card = queue?.[0];
  const total = reviewed + (queue?.length ?? 0);

  const rate = useCallback(
    async (rating: ReviewRating) => {
      if (!card) return;
      const updated = await api.post<FlashCard>(`/flashcards/cards/${card.id}/review`, { rating });
      setQueue(prev => {
        const rest = (prev ?? []).slice(1);
        return rating === "again" ? [...rest, updated] : rest; // forgotten cards return at the end
      });
      if (rating !== "again") setReviewed(n => n + 1);
      setRevealed(false);
      refresh(keys.decks);
    },
    [card]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        const button = BUTTONS.find(b => b.key === e.key);
        if (button) rate(button.rating);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, rate]);

  if (isLoading || queue === null) return <p className="text-muted-foreground">Loading...</p>;

  if (!card) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <PartyPopper className="h-10 w-10 text-primary" />
          <p className="text-xl font-semibold">All caught up</p>
          <p className="text-sm text-muted-foreground">
            {reviewed > 0 ? `You reviewed ${reviewed} card${reviewed > 1 ? "s" : ""}.` : "Nothing is due in this deck right now."}
          </p>
          <Button onClick={onExit}>Back to decks</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onExit}>
          ← Decks
        </Button>
        <Progress value={(reviewed / Math.max(1, total)) * 100} className="flex-1" />
        <span className="text-sm text-muted-foreground">
          {reviewed}/{total}
        </span>
      </div>

      <Card className="min-h-72">
        <CardContent className="flex min-h-64 flex-col items-center justify-center gap-6 py-10 text-center">
          <p className="whitespace-pre-wrap text-2xl font-medium">{card.front}</p>
          {revealed && (
            <>
              <div className="h-px w-full bg-border" />
              <p className="whitespace-pre-wrap text-xl text-muted-foreground">{card.back}</p>
            </>
          )}
        </CardContent>
      </Card>

      {revealed ? (
        <div className="grid grid-cols-4 gap-2">
          {BUTTONS.map(b => (
            <Button key={b.rating} variant={b.variant} className="h-auto flex-col py-2" onClick={() => rate(b.rating)}>
              <span>{b.label}</span>
              <span className="text-[11px] opacity-80">
                {describeInterval(card, b.rating)} · {b.key}
              </span>
            </Button>
          ))}
        </div>
      ) : (
        <Button className="w-full" size="lg" onClick={() => setRevealed(true)}>
          Show answer (Space)
        </Button>
      )}
    </div>
  );
}
