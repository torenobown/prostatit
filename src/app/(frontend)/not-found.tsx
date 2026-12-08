import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap page-wrap" id="content" tabIndex={-1}>
      <h1 className="text-3xl font-bold tracking-tight">Страница не найдена</h1>
      <Link href="/" className="text-link mt-4 inline-block">Вернуться в каталог</Link>
    </main>
  );
}
