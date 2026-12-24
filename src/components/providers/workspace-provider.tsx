"use client";

import * as React from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  clearAccountLocalData,
  getGuestDraftCount,
  migrateGuestDraftsToUser,
  setWorkspaceUserScope,
  hydrateWorkspaceFromCloud,
} from "@/lib/store/workspace-store";
import { fetchAllCloudWorkspaceData } from "@/lib/store/supabase-sync";

interface WorkspaceContextValue {
  ready: boolean;
  userId: string | null;
  isAdmin: boolean;
  isSignedIn: boolean;
  workspaceEpoch: number;
  pendingGuestDrafts: number;
  approveGuestMigration: () => void;
  dismissGuestMigration: () => void;
}

const WorkspaceContext = React.createContext<WorkspaceContextValue>({
  ready: false,
  userId: null,
  isAdmin: false,
  isSignedIn: false,
  workspaceEpoch: 0,
  pendingGuestDrafts: 0,
  approveGuestMigration: () => {},
  dismissGuestMigration: () => {},
});

export function useWorkspace() {
  return React.useContext(WorkspaceContext);
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(() => !createClient());
  const [userId, setUserId] = React.useState<string | null>(null);
  const [isAdmin, setIsAdmin] = React.useState(false);
  const [workspaceEpoch, setWorkspaceEpoch] = React.useState(0);
  const [pendingGuestDrafts, setPendingGuestDrafts] = React.useState(0);

  const syncAccount = React.useCallback(async (uid: string | null) => {
    setWorkspaceUserScope(uid);
    setUserId(uid);

    if (!uid) {
      setIsAdmin(false);
      setPendingGuestDrafts(0);
      setWorkspaceEpoch((e) => e + 1);
      setReady(true);
      return;
    }

    const supabase = createClient();
    if (supabase) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", uid)
        .single();
      setIsAdmin(profile?.role === "admin");

      const cloud = await fetchAllCloudWorkspaceData();
      if (cloud.ok) {
        hydrateWorkspaceFromCloud(cloud.data);
      } else {
        toast.error(`Cloud sync failed: ${cloud.error}`);
      }
    }

    setPendingGuestDrafts(getGuestDraftCount());
    setWorkspaceEpoch((e) => e + 1);
    setReady(true);
  }, []);

  React.useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setWorkspaceUserScope(null);
      return;
    }

    supabase.auth.getUser().then(({ data: { user } }) => {
      syncAccount(user?.id ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUid = session?.user?.id ?? null;
      syncAccount(nextUid);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [syncAccount]);

  const approveGuestMigration = () => {
    if (!userId) return;
    const count = migrateGuestDraftsToUser(userId);
    clearAccountLocalData("guest");
    setPendingGuestDrafts(0);
    setWorkspaceEpoch((e) => e + 1);
    toast.success(`Migrated ${count} guest resume draft(s) into your account.`);
  };

  const dismissGuestMigration = () => {
    setPendingGuestDrafts(0);
  };

  return (
    <WorkspaceContext.Provider
      value={{
        ready,
        userId,
        isAdmin,
        isSignedIn: Boolean(userId),
        workspaceEpoch,
        pendingGuestDrafts,
        approveGuestMigration,
        dismissGuestMigration,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
