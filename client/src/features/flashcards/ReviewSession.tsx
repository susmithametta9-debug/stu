/**
 * REVIEW SESSION
 * ==============
 * Shows due cards one at a time, as a paper card on a small stack that
 * turns over to reveal the answer (the flip is CSS: .flip-* in index.css).
 *   Space          turn the card over
 *   1 / 2 / 3 / 4  again / hard / good / easy
 * Each rating is sent to the server, which schedules the next review
 * (shared/spacedRepetition.ts). Cards rated "again" come back this session.
 */
import Enso from "@/components/art/Enso";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { keys, refresh } from "@/lib/queries";
import type { FlashCard } from "@shared/models";
import { describeInterval, type ReviewRating } from "@shared/spacedRepetition";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

/** The four answers. Tones go from vermilion (forgot) to sakura (too easy). */
const BUTTONS: { rating: ReviewRating; label: string; key: string; tone: string }[] = [
  { rating: "again", label: "Again", key: "1", tone: "bg-shu/10 text-shu ring-shu/25 hover:bg-shu/15" },
  { rating: "hard", label: "Hard", key: "2", tone: "bg-muted text-foreground ring-border hover:bg-muted/70" },
  { rating: "good", label: "Good", key: "3", tone: "bg-primary text-primary-foreground ring-primary hover:opacity-90" },
  { rating: "easy", label: "Easy", key: "4", tone: "bg-secondary text-secondary-foreground ring-border hover:opacity-90" },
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
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <Enso className="h-20 w-20 opacity-80" />
        <p className="mt-6 font-serif text-2xl font-medium">All caught up</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {reviewed > 0
            ? `You reviewed ${reviewed} card${reviewed > 1 ? "s" : ""}. They'll come back right before you'd forget them.`
            : "Nothing is due in this deck right now."}
        </p>
        <Button variant="outline" className="mt-6 rounded-full px-6" onClick={onExit}>
          Back to decks
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-4">
        <button onClick={onExit} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Decks
        </button>
        <div className="h-px flex-1 overflow-hidden rounded-full bg-border">
          <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${(reviewed / Math.max(1, total)) * 100}%` }} />
        </div>
        <span className="font-serif text-sm tabular-nums text-muted-foreground">
          {reviewed + 1} <span className="opacity-60">of</span> {total}
        </span>
      </div>

      {/* The card, with two more peeking out beneath it like a deck */}
      <div className="relative mt-8">
        <div className="absolute inset-x-6 -bottom-3 h-full rounded-[26px] bg-card/70 ring-1 ring-border/50" aria-hidden />
        <div className="absolute inset-x-3 -bottom-1.5 h-full rounded-[26px] bg-card/85 ring-1 ring-border/60" aria-hidden />
        <div className="flip-card relative h-[340px]">
          <div
            className={cn("flip-inner relative h-full w-full cursor-pointer", revealed && "flipped")}
            onClick={() => setRevealed(true)}
          >
            <CardFace label="Question" kanji="問">
              <p className="whitespace-pre-wrap font-serif text-[1.85rem] font-medium leading-snug">{card.front}</p>
              {!revealed && <p className="mt-8 text-xs uppercase tracking-[0.25em] text-muted-foreground">Space to turn over</p>}
            </CardFace>
            <CardFace label="Answer" kanji="答" back>
              <p className="text-sm text-muted-foreground">{card.front}</p>
              <span className="my-5 block h-px w-12 bg-shu/40" />
              <p className="whitespace-pre-wrap font-serif text-[1.6rem] font-medium leading-snug">{card.back}</p>
            </CardFace>
          </div>
        </div>
      </div>

      <div className={cn("mt-10 grid grid-cols-4 gap-3 transition-opacity duration-500", revealed ? "opacity-100" : "pointer-events-none opacity-0")}>
        {BUTTONS.map(b => (
          <button
            key={b.rating}
            onClick={() => rate(b.rating)}
            className={cn("flex flex-col items-center rounded-2xl px-3 py-3 ring-1 transition-all duration-200 hover:-translate-y-0.5", b.tone)}
          >
            <span className="text-sm font-medium">{b.label}</span>
            <span className="mt-0.5 text-[11px] opacity-75">{describeInterval(card, b.rating)}</span>
            <kbd className="mt-2 rounded-md px-1.5 text-[10px] opacity-60 ring-1 ring-current/30">{b.key}</kbd>
          </button>
        ))}
      </div>
    </div>
  );
}

/** One side of the card: paper, a quiet label, and a faint kanji in the corner. */
function CardFace({ label, kanji, back = false, children }: { label: string; kanji: string; back?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flip-face absolute inset-0 flex flex-col items-center justify-center overflow-auto rounded-[26px] bg-card px-10 py-10 text-center ring-1 ring-border/70",
        "shadow-[0_24px_50px_-30px_hsl(var(--foreground)/0.45)]",
        back && "flip-back"
      )}
    >
      <span className="absolute left-7 top-6 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">{label}</span>
      <span className="absolute right-7 top-5 font-serif text-xl text-shu/70">{kanji}</span>
      {children}
    </div>
  );
}
