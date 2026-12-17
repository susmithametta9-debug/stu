/**
 * IMPORT FROM CANVAS
 * In Canvas: Course > Settings > "Export Course Content" or the student
 * "Download Course Content" ZIP. Drop that ZIP here to import the course
 * with all assignments, quizzes and files.
 */
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { keys, refresh } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface ImportResult {
  title: string;
  assignmentCount: number;
  quizCount: number;
  fileCount: number;
}

export default function ImportCanvasCard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const importZip = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const result = await api.upload<ImportResult>("/courses/import-canvas", [file], "file");
      toast.success(
        `Imported ${result.title}: ${result.assignmentCount} assignments, ${result.quizCount} quizzes, ${result.fileCount} files`
      );
      await refresh(keys.courses, keys.assignments, keys.quizzes, keys.files);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Card
      className={cn("cursor-pointer border-dashed transition-colors", dragging && "border-primary bg-accent")}
      onClick={() => inputRef.current?.click()}
      onDragOver={e => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault();
        setDragging(false);
        importZip(e.dataTransfer.files[0]);
      }}
    >
      <CardContent className="flex items-center gap-4">
        {busy ? <Spinner className="h-6 w-6" /> : <Upload className="h-6 w-6 text-muted-foreground" />}
        <div>
          <p className="font-medium">{busy ? "Importing..." : "Import a course from Canvas"}</p>
          <p className="text-sm text-muted-foreground">Drop the course export .zip here, or click to choose it.</p>
        </div>
        <input ref={inputRef} type="file" accept=".zip" hidden onChange={e => importZip(e.target.files?.[0])} />
      </CardContent>
    </Card>
  );
}
