import AdminLibrary from "@/components/admin-library";

export const metadata = {
  title: "Manage music · Daddy's Music Library",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="flex min-h-screen flex-col items-center px-5 py-10 sm:px-6">
      <div className="mb-8 w-full max-w-2xl">
        <a href="/" className="text-sm font-medium text-neutral-500 hover:text-neutral-900">← Back to music</a>
      </div>
      <AdminLibrary />
    </main>
  );
}
