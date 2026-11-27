export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
        <h1 className="text-3xl font-bold text-slate-900">
          My GitHub Profile
        </h1>

        <p className="mt-3 text-slate-600">
          Sign in to view your GitHub profile.
        </p>

        <a
          href="/api/auth/login/github"
          className="mt-8 inline-flex rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          Sign in with GitHub
        </a>
      </section>
    </main>
  );
}
