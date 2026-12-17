/**
 * SETTINGS & BACKUP
 * =================
 *   Profile       your name (shown on Today), school, semester
 *   Focus timer   block lengths and daily goal
 *   Backup        download everything as one file; restore from a backup
 *   Appearance    light / dark
 *   Privacy       where the data lives (nothing is ever uploaded)
 */
import { useDialogs } from "@/components/common/Dialogs";
import { useTheme } from "@/app/ThemeContext";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { desktop } from "@/lib/desktop";
import { keys, refresh, useProfile } from "@/lib/queries";
import type { Profile } from "@shared/models";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Download, ShieldCheck, Upload } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { data: profile } = useProfile();
  if (!profile) return null;
  return (
    <div className="space-y-6">
      <PageHeader title="Settings & backup" />
      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileCard profile={profile} />
        <FocusCard profile={profile} />
        <BackupCard />
        <AppearanceCard />
      </div>
    </div>
  );
}

async function saveProfile(patch: Partial<Profile>) {
  await api.patch("/profile", patch);
  await refresh(keys.profile);
  toast.success("Saved");
}

/** A labelled input that saves when you leave it. */
function Field({
  label,
  value,
  type = "text",
  onSave,
}: {
  label: string;
  value: string | number;
  type?: string;
  onSave: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} defaultValue={value} onBlur={e => e.target.value !== String(value) && onSave(e.target.value)} />
    </div>
  );
}

function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="Your name" value={profile.name} onSave={name => saveProfile({ name })} />
        <Field label="School" value={profile.school} onSave={school => saveProfile({ school })} />
        <Field label="Semester" value={profile.semester} onSave={semester => saveProfile({ semester })} />
      </CardContent>
    </Card>
  );
}

function FocusCard({ profile }: { profile: Profile }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Focus timer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="Focus block (minutes)" type="number" value={profile.focusMinutes} onSave={v => saveProfile({ focusMinutes: Number(v) })} />
        <Field label="Break (minutes)" type="number" value={profile.breakMinutes} onSave={v => saveProfile({ breakMinutes: Number(v) })} />
        <Field label="Daily goal (minutes)" type="number" value={profile.dailyFocusGoal} onSave={v => saveProfile({ dailyFocusGoal: Number(v) })} />
      </CardContent>
    </Card>
  );
}

function BackupCard() {
  const dialogs = useDialogs();
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: info, refetch: refetchInfo } = useQuery({
    queryKey: ["backupInfo"],
    queryFn: () => api.get<{ dataFolder: string; databaseBytes: number; restorePending: boolean }>("/backup/info"),
  });

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const ok = await dialogs.confirm({
      title: "Restore from this backup?",
      description: "Everything in Student Hub will be replaced by the backup. Your current data is kept as a safety copy first.",
      confirmLabel: "Restore",
    });
    if (!ok) return;
    try {
      const result = await api.upload<{ message: string }>("/backup/restore", [file], "file");
      if (desktop) {
        // The desktop app can finish the restore right away.
        toast.success("Backup restored. Reloading...");
        await desktop.restart();
        return;
      }
      toast.success(result.message, { duration: 10000 });
      refetchInfo();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Backup & export</CardTitle>
        <CardDescription>
          One file holds everything: courses, notes, grades, flashcards and files. Keep a copy on a USB stick or cloud
          drive.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href={api.url("/backup/download")} download>
              <Download className="h-4 w-4" /> Download backup
            </a>
          </Button>
          <Button variant="outline" onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Restore from backup
          </Button>
          <Button variant="outline" asChild>
            <a href={api.url("/calendar/export.ics")} download>
              <CalendarDays className="h-4 w-4" /> Export deadlines (.ics)
            </a>
          </Button>
          <input ref={inputRef} type="file" accept=".db" hidden onChange={e => restore(e.target.files?.[0])} />
        </div>
        {info?.restorePending && (
          <p className="flex flex-wrap items-center gap-3 text-sm font-medium text-primary">
            A restore is waiting. Restart Student Hub to finish it.
            {desktop && (
              <Button size="sm" variant="outline" onClick={() => desktop?.restart()}>
                Restart now
              </Button>
            )}
          </p>
        )}
        <div className="flex items-start gap-3 rounded-lg bg-muted p-3 text-sm">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium">Private by design</p>
            <p className="text-muted-foreground">
              No account, no cloud, no tracking. Everything lives in{" "}
              <code className="break-all">{info?.dataFolder ?? "..."}</code>
              {info && ` (${(info.databaseBytes / 1024 / 1024).toFixed(1)} MB).`}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AppearanceCard() {
  const { theme, toggleTheme, petals, setPetals } = useTheme();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="flex items-center justify-between gap-4 text-sm">
          <span>
            Night mode
            <span className="block text-xs text-muted-foreground">Yozakura: cherry blossoms under the moon.</span>
          </span>
          <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} />
        </label>
        <label className="flex items-center justify-between gap-4 text-sm">
          <span>
            Falling petals
            <span className="block text-xs text-muted-foreground">
              A few petals drifting in the background. Turn off for zero motion.
            </span>
          </span>
          <Switch checked={petals} onCheckedChange={setPetals} />
        </label>
      </CardContent>
    </Card>
  );
}
