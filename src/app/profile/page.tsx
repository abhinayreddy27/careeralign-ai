"use client";

import * as React from "react";
import { toast } from "sonner";
import { User } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getScopedStorageKey } from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";

function readProfileStorage(): { fullName: string; headline: string; email: string } {
  try {
    const saved = window.localStorage.getItem(getScopedStorageKey("profile"));
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore
  }
  return { fullName: "", headline: "", email: "" };
}

export default function ProfilePage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="User Profile">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading profile...</div>
      </AppShell>
    );
  }
  return <ProfileContent key={workspaceEpoch} />;
}

function ProfileContent() {
  const [fullName, setFullName] = React.useState(() => readProfileStorage().fullName || "");
  const [headline, setHeadline] = React.useState(() => readProfileStorage().headline || "");
  const [email, setEmail] = React.useState(() => readProfileStorage().email || "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    window.localStorage.setItem(
      getScopedStorageKey("profile"),
      JSON.stringify({ fullName, headline, email })
    );
    toast.success("Profile updated.");
  };

  return (
    <AppShell title="User Profile">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4 w-4" /> Account Profile
          </CardTitle>
          <CardDescription>
            Manage your display name and career headline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aarav Sharma" />
            </div>
            <div className="space-y-1">
              <Label>Career Headline</Label>
              <Input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Software Engineer" />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <Button type="submit">Save Profile</Button>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
