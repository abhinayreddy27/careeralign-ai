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
import {
  fetchAllCloudWorkspaceData,
  reportCloudSyncState,
  subscribeCloudSyncState,
  type CloudSyncState,
} from "@/lib/store/supabase-sync";

interface WorkspaceContextValue {
  ready: boolean;
  userId: string | null;
  isAdmin: boolean;
  isSignedIn: boolean;
  workspaceEpoch: number;
  cloudSyncError: string | null;
  syncState: CloudSyncState;
  isOffline: boolean;
  pendingGuestDrafts: number;
  approveGuestMigration: () => void;
  dismissGuestMigration: () => void;
  resyncCloud: () => Promise<void>;
}

const WorkspaceContext = React.createContext<WorkspaceContextValue>({
  ready: false,
  userId: null,
  isAdmin: false,
  isSignedIn: false,
  workspaceEpoch: 0,
  cloudSyncError: null,
  syncState: "idle",
  isOffline: false,
  pendingGuestDrafts: 0,
  approveGuestMigration: () => {},
  dismissGuestMigration: () => {},
  resyncCloud: async () => {},
});

export function useWorkspace() {
  return React.useContext(WorkspaceContext);
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOfflineSnapshot() {
  return typeof navigator !== "undefined" ? !navigator.onLine : false;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(() => !createClient());
  const [userId, setUserId] = React.useState<string | null>(null);
  const [isAdmin, setIsAdmin] = React.useState(false);
  const [workspaceEpoch, setWorkspaceEpoch] = React.useState(0);
  const [cloudSyncError, setCloudSyncError] = React.useState<string | null>(null);
  const [syncState, setSyncState] = React.useState<CloudSyncState>("idle");
  const [pendingGuestDrafts, setPendingGuestDrafts] = React.useState(0);

  const isOffline = React.useSyncExternalStore(
    subscribeOnlineStatus,
    getOfflineSnapshot,
    () => false
  );

  React.useEffect(() => {
    const onOnline = () => {
      if (userId) reportCloudSyncState("sync_pending");
    };
    const onOffline = () => {
      reportCloudSyncState("saved_local");
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [userId]);

  React.useEffect(() => {
    return subscribeCloudSyncState((state) => {
      setSyncState(state);
    });
  }, []);

  const syncSeqRef = React.useRef(0);
  const activeUserRef = React.useRef<string | null | undefined>(undefined);
  const lastSyncErrorRef = React.useRef<string | null>(null);

  const syncAccount = React.useCallback(async (uid: string | null, force = false) => {
    if (!force && activeUserRef.current === uid) {
      return;
    }
    const seq = ++syncSeqRef.current;
    activeUserRef.current = uid;

    setWorkspaceUserScope(uid);
    setUserId(uid);

    if (!uid) {
      setIsAdmin(false);
      setCloudSyncError(null);
      lastSyncErrorRef.current = null;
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
      if (seq !== syncSeqRef.current) return;
      setIsAdmin(profile?.role === "admin");

      const cloud = await fetchAllCloudWorkspaceData();
      if (seq !== syncSeqRef.current) return;

      if (cloud.ok) {
        hydrateWorkspaceFromCloud(cloud.data);
        setCloudSyncError(null);
        lastSyncErrorRef.current = null;
      } else {
        setCloudSyncError(cloud.error);
        if (lastSyncErrorRef.current !== cloud.error) {
          lastSyncErrorRef.current = cloud.error;
          toast.error(`Cloud sync failed: ${cloud.error}`, { id: "cloud-sync-error" });
        }
      }
    }

    if (seq !== syncSeqRef.current) return;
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

    let mounted = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!mounted) return;
      syncAccount(user?.id ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUid = session?.user?.id ?? null;
      if (event === "TOKEN_REFRESHED" && nextUid === activeUserRef.current) {
        return;
      }
      if (event === "SIGNED_OUT") {
        syncAccount(null, true);
        return;
      }
      syncAccount(nextUid);
    });

    return () => {
      mounted = false;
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

  const resyncCloud = React.useCallback(async () => {
    await syncAccount(activeUserRef.current ?? null, true);
  }, [syncAccount]);

  return (
    <WorkspaceContext.Provider
      value={{
        ready,
        userId,
        isAdmin,
        isSignedIn: Boolean(userId),
        workspaceEpoch,
        cloudSyncError,
        syncState,
        isOffline,
        pendingGuestDrafts,
        approveGuestMigration,
        dismissGuestMigration,
        resyncCloud,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
