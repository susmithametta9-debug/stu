/**
 * FILES
 * =====
 * Syllabi, slides, PDFs and anything else, stored inside the app's
 * database (so one backup has everything). Drop files anywhere on the card
 * to upload. Click a name to open it; files from Canvas imports show here too.
 */
import { useDialogs } from "@/components/common/Dialogs";
import CourseSelect from "@/components/common/CourseSelect";
import CourseTag from "@/components/common/CourseTag";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { keys, refresh, useFiles } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Download, FileText, FolderOpen, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export default function FilesPage() {
  const dialogs = useDialogs();
  const { data: files = [] } = useFiles();
  const [courseId, setCourseId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const visible = files
    .filter(f => courseId === null || f.courseId === courseId)
    .filter(f => f.fileName.toLowerCase().includes(query.toLowerCase()));

  const upload = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    try {
      await api.upload("/files", [...list], "files", { courseId });
      toast.success(`Uploaded ${list.length} file${list.length > 1 ? "s" : ""}`);
      await refresh(keys.files);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const remove = async (id: number, name: string) => {
    if (!(await dialogs.confirm({ title: `Delete ${name}?`, description: "The file is removed from Student Hub.", danger: true }))) return;
    await api.del(`/files/${id}`);
    await refresh(keys.files);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Files"
        description="Everything is stored on this computer, inside your Student Hub data."
        actions={
          <Button onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Upload
          </Button>
        }
      />
      <input ref={inputRef} type="file" multiple hidden onChange={e => upload(e.target.files)} />
      <div className="flex flex-wrap gap-3">
        <div className="w-72">
          <CourseSelect value={courseId} onChange={setCourseId} allowNone noneLabel="All courses" />
        </div>
        <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search file names" className="max-w-xs" />
      </div>

      <Card
        className={cn("py-0 transition-colors", dragging && "border-primary bg-accent")}
        onDragOver={e => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
      >
        <CardContent className="divide-y p-0">
          {visible.length === 0 && (
            <EmptyState icon={FolderOpen} title={query ? "No matching files" : "No files yet"} className="border-0 bg-transparent shadow-none backdrop-blur-none">
              Drop PDFs, slides or images anywhere on this panel, or use Upload. They're kept on this computer.
            </EmptyState>
          )}
          {visible.map(file => (
            <div key={file.id} className="flex items-center gap-3 px-4 py-2.5">
              <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <a
                  href={api.url(`/files/${file.id}/download?inline=1`)}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-sm font-medium hover:underline"
                >
                  {file.fileName}
                </a>
                <div className="flex gap-3">
                  <CourseTag courseId={file.courseId} />
                  <span className="text-xs text-muted-foreground">
                    {formatBytes(file.fileSize ?? 0)} · {format(new Date(file.uploadedAt), "MMM d, yyyy")}
                  </span>
                </div>
              </div>
              <Button variant="ghost" size="icon" asChild aria-label="Download">
                <a href={api.url(`/files/${file.id}/download`)} download>
                  <Download className="h-4 w-4" />
                </a>
              </Button>
              <Button variant="ghost" size="icon" onClick={() => remove(file.id, file.fileName)} aria-label="Delete file">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
