import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
      <div className="text-5xl font-bold text-[var(--primary)]">404</div>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-[var(--muted-foreground)] max-w-md">
        The page you requested does not exist or has been moved.
      </p>
      <div className="flex gap-3">
        <Link href="/">
          <Button variant="outline">Home</Button>
        </Link>
        <Link href="/dashboard">
          <Button>Go to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
