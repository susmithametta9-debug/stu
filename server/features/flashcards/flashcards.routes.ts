/**
 * FLASHCARDS API  (/api/flashcards)
 * =================================
 * Scheduling rules live in shared/spacedRepetition.ts.
 *
 *   GET    /decks                  decks with card and due counts
 *   POST   /decks                  { title, courseId? }
 *   PATCH  /decks/:id
 *   DELETE /decks/:id
 *   GET    /decks/:id/cards        every card in a deck
 *   GET    /decks/:id/due          cards due now (the review queue)
 *   POST   /decks/:id/cards        { front, back }  or  { bulkText }
 *   PATCH  /cards/:id              edit front/back
 *   DELETE /cards/:id
 *   POST   /cards/:id/review       { rating: again|hard|good|easy }
 */
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { Router } from "express";
import type { DeckSummary } from "../../../shared/models";
import {
  newCardSchedule,
  parseCardLines,
  scheduleReview,
  type ReviewRating,
} from "../../../shared/spacedRepetition";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { flashCards, flashDecks } from "../../database/schema";
import { LOCAL_USER_ID } from "../../http/localUser";
import {
  HttpError,
  optionalId,
  optionalNumber,
  pickPatch,
  readId,
  requireText,
  route,
} from "../../http/routeHelpers";

export const flashcardsRouter = Router();

const RATINGS: ReviewRating[] = ["again", "hard", "good", "easy"];

// ---------------------------------------------------------------------------
// Decks
// ---------------------------------------------------------------------------

flashcardsRouter.get(
  "/decks",
  route((): DeckSummary[] => {
    const now = nowIso();
    return db
      .select({
        id: flashDecks.id,
        title: flashDecks.title,
        courseId: flashDecks.courseId,
        createdAt: flashDecks.createdAt,
        cardCount: sql<number>`count(${flashCards.id})`,
        dueCount: sql<number>`coalesce(sum(case when ${flashCards.dueAt} <= ${now} then 1 else 0 end), 0)`,
      })
      .from(flashDecks)
      .leftJoin(flashCards, eq(flashCards.deckId, flashDecks.id))
      .groupBy(flashDecks.id)
      .orderBy(asc(flashDecks.title))
      .all();
  })
);

flashcardsRouter.post(
  "/decks",
  route(req =>
    db
      .insert(flashDecks)
      .values({
        userId: LOCAL_USER_ID,
        title: requireText(req.body.title, "Deck title"),
        courseId: optionalId(req.body.courseId),
        createdAt: nowIso(),
      })
      .returning()
      .get()
  )
);

flashcardsRouter.patch(
  "/decks/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Deck title"),
      courseId: optionalId,
    });
    const updated = db
      .update(flashDecks)
      .set(patch)
      .where(eq(flashDecks.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Deck not found");
    return updated;
  })
);

flashcardsRouter.delete(
  "/decks/:id",
  route(req => {
    db.delete(flashDecks).where(eq(flashDecks.id, readId(req))).run();
  })
);

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

flashcardsRouter.get(
  "/decks/:id/cards",
  route(req =>
    db
      .select()
      .from(flashCards)
      .where(eq(flashCards.deckId, readId(req)))
      .orderBy(asc(flashCards.id))
      .all()
  )
);

flashcardsRouter.get(
  "/decks/:id/due",
  route(req =>
    db
      .select()
      .from(flashCards)
      .where(and(eq(flashCards.deckId, readId(req)), lte(flashCards.dueAt, nowIso())))
      .orderBy(asc(flashCards.dueAt))
      .all()
  )
);

flashcardsRouter.post(
  "/decks/:id/cards",
  route(req => {
    const deckId = readId(req);
    const cards =
      typeof req.body.bulkText === "string"
        ? parseCardLines(req.body.bulkText)
        : [{ front: requireText(req.body.front, "Front"), back: requireText(req.body.back, "Back") }];
    if (cards.length === 0) {
      throw new HttpError(400, 'No cards found. Put one card per line: "front :: back".');
    }
    const now = nowIso();
    return db.transaction(tx =>
      cards.map(card =>
        tx
          .insert(flashCards)
          .values({ deckId, ...card, ...newCardSchedule(), createdAt: now })
          .returning()
          .get()
      )
    );
  })
);

flashcardsRouter.patch(
  "/cards/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      front: v => requireText(v, "Front"),
      back: v => requireText(v, "Back"),
    });
    const updated = db
      .update(flashCards)
      .set(patch)
      .where(eq(flashCards.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Card not found");
    return updated;
  })
);

flashcardsRouter.delete(
  "/cards/:id",
  route(req => {
    db.delete(flashCards).where(eq(flashCards.id, readId(req))).run();
  })
);

flashcardsRouter.post(
  "/cards/:id/review",
  route(req => {
    const rating = req.body.rating as ReviewRating;
    if (!RATINGS.includes(rating)) throw new HttpError(400, "Rating must be again, hard, good or easy");

    const id = readId(req);
    const card = db.select().from(flashCards).where(eq(flashCards.id, id)).get();
    if (!card) throw new HttpError(404, "Card not found");

    const next = scheduleReview(card, rating);
    return db
      .update(flashCards)
      .set({ ...next, lastReviewedAt: nowIso() })
      .where(eq(flashCards.id, id))
      .returning()
      .get();
  })
);
