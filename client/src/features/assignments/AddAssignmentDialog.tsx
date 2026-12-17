/**
 * Two ways to add coursework:
 *   Manual       one assignment or quiz with a due date
 *   From Canvas  paste the text of a Canvas assignments page; each line
 *                with a title and due date becomes an assignment
 */
import CourseSelect from "@/components/common/CourseSelect";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { fromDateTimeInput } from "@/lib/dates";
import { keys, refresh } from "@/lib/queries";
import { useState } from "react";
import { toast } from "sonner";

export default function AddAssignmentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [courseId, setCourseId] = useState<number | null>(null);
  const [kind, setKind] = useState<"assignments" | "quizzes">("assignments");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [points, setPoints] = useState("");
  const [pasted, setPasted] = useState("");

  const done = async (message: string) => {
    toast.success(message);
    await refresh(keys.assignments, keys.quizzes);
    setTitle("");
    setDue("");
    setPoints("");
    setPasted("");
    onClose();
  };

  const addOne = async () => {
    try {
      await api.post(`/${kind}`, { courseId, title, dueDate: fromDateTimeInput(due), pointsPossible: points || null });
      await done(`Added ${title}`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const addPasted = async () => {
    try {
      const result = await api.post<{ count: number }>("/assignments/paste", { courseId, text: pasted });
      await done(`Added ${result.count} assignments`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add coursework</DialogTitle>
          <DialogDescription>Pick the course first.</DialogDescription>
        </DialogHeader>
        <CourseSelect value={courseId} onChange={setCourseId} />
        <Tabs defaultValue="manual">
          <TabsList className="w-full">
            <TabsTrigger value="manual">Manual</TabsTrigger>
            <TabsTrigger value="paste">Paste from Canvas</TabsTrigger>
          </TabsList>
          <TabsContent value="manual" className="space-y-3 pt-2">
            <div className="flex gap-2">
              <Button type="button" variant={kind === "assignments" ? "default" : "outline"} size="sm" onClick={() => setKind("assignments")}>
                Assignment
              </Button>
              <Button type="button" variant={kind === "quizzes" ? "default" : "outline"} size="sm" onClick={() => setKind("quizzes")}>
                Quiz
              </Button>
            </div>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Homework 7" />
            </div>
            <div className="grid grid-cols-[1fr_100px] gap-2">
              <div className="space-y-1.5">
                <Label>Due</Label>
                <Input type="datetime-local" value={due} onChange={e => setDue(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Points</Label>
                <Input type="number" value={points} onChange={e => setPoints(e.target.value)} />
              </div>
            </div>
            <Button className="w-full" onClick={addOne} disabled={!courseId || !title.trim()}>
              Add
            </Button>
          </TabsContent>
          <TabsContent value="paste" className="space-y-3 pt-2">
            <Textarea
              rows={8}
              value={pasted}
              onChange={e => setPasted(e.target.value)}
              placeholder={"Open the course's Assignments or Grades page in Canvas,\nselect all, copy, and paste here."}
            />
            <Button className="w-full" onClick={addPasted} disabled={!courseId || !pasted.trim()}>
              Find assignments
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
