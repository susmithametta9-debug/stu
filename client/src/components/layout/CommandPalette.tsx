/**
 * COMMAND PALETTE (Ctrl+K)
 * ========================
 * One search box over everything: pages, courses, assignments, quizzes,
 * notes, to-dos, files and flashcard decks. Picking a result opens it.
 * Everything is already loaded locally, so search is instant and offline.
 */
import { ROUTES } from "@/app/routes";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { api } from "@/lib/api";
import { formatDue } from "@/lib/dates";
import {
  useAllNotes,
  useAssignments,
  useCourses,
  useDecks,
  useFiles,
  useQuizzes,
  useTodos,
} from "@/lib/queries";
import { BookOpen, CheckSquare, ClipboardList, File, FileText, Layers, NotebookPen, Plus } from "lucide-react";
import { useLocation } from "wouter";
import { openQuickAdd, openSyllabusImport } from "@/features/capture/openCapture";

export default function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [, navigate] = useLocation();
  const { data: courses = [] } = useCourses();
  const { data: assignments = [] } = useAssignments();
  const { data: quizzes = [] } = useQuizzes();
  const { data: notes = [] } = useAllNotes();
  const { data: todos = [] } = useTodos();
  const { data: files = [] } = useFiles();
  const { data: decks = [] } = useDecks();

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Search" description="Search everything">
      <CommandInput placeholder="Type to search pages, courses, assignments, notes..." />
      <CommandList>
        <CommandEmpty>Nothing found.</CommandEmpty>

        <CommandGroup heading="Add">
          <CommandItem value="add quick add new task assignment exam" onSelect={() => { onOpenChange(false); openQuickAdd(); }}>
            <Plus /> Quick add…
          </CommandItem>
          <CommandItem value="add import syllabus dates schedule" onSelect={() => { onOpenChange(false); openSyllabusImport(); }}>
            <FileText /> Import a syllabus…
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Pages">
          {ROUTES.map(route => (
            <CommandItem key={route.path} value={`page ${route.label}`} onSelect={() => go(route.path)}>
              <route.icon /> {route.label}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Courses">
          {courses.map(c => (
            <CommandItem key={c.id} value={`course ${c.courseCode} ${c.title}`} onSelect={() => go("/courses")}>
              <BookOpen /> {c.courseCode ? `${c.courseCode} · ` : ""}
              {c.title}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Assignments & quizzes">
          {[...assignments, ...quizzes].map(item => (
            <CommandItem
              key={`${"isGraded" in item ? "a" : "q"}${item.id}`}
              value={`due ${item.title} ${item.id}`}
              onSelect={() => go("/assignments")}
            >
              <ClipboardList /> <span className="flex-1">{item.title}</span>
              <span className="text-xs text-muted-foreground">{formatDue(item.dueDate)}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Notes">
          {notes.map(n => (
            <CommandItem
              key={n.id}
              value={`note ${n.title} ${stripHtml(n.content).slice(0, 300)} ${n.id}`}
              onSelect={() => go(`/notes?note=${n.id}`)}
            >
              <NotebookPen /> {n.title}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="To-dos">
          {todos.map(t => (
            <CommandItem key={t.id} value={`todo ${t.title} ${t.id}`} onSelect={() => go("/todos")}>
              <CheckSquare /> {t.title}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Flashcard decks">
          {decks.map(d => (
            <CommandItem key={d.id} value={`deck ${d.title} ${d.id}`} onSelect={() => go(`/flashcards?deck=${d.id}`)}>
              <Layers /> {d.title}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Files">
          {files.map(f => (
            <CommandItem
              key={f.id}
              value={`file ${f.fileName} ${f.id}`}
              onSelect={() => {
                onOpenChange(false);
                window.open(api.url(`/files/${f.id}/download?inline=1`), "_blank");
              }}
            >
              <File /> {f.fileName}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

function stripHtml(html: string | null) {
  return (html ?? "").replace(/<[^>]+>/g, " ");
}
