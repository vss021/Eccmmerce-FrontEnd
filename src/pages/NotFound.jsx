import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiSearch, FiHome, FiHelpCircle } from "react-icons/fi";
import { useCategoriesQuery } from "../api/catalog.js";
import { Button, Img, Skeleton } from "../components/ui/index.jsx";
import Seo from "../lib/seo.jsx";

export default function NotFound() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const { data: cats, isLoading } = useCategoriesQuery();

  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:py-16">
      <Seo title="Page not found" noindex />
      <p className="text-6xl font-extrabold tracking-tight text-green-600 sm:text-7xl" aria-hidden>404</p>
      <h1 className="mt-3 text-2xl font-bold text-gray-900">We couldn't find that page</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">The link may be broken or the page may have moved. Try searching for what you need, or pick a category below.</p>

      <form onSubmit={submit} role="search" className="mx-auto mt-6 flex max-w-md overflow-hidden rounded-lg border border-gray-300 bg-white focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-600/20">
        <label htmlFor="nf-search" className="sr-only">Search products</label>
        <input id="nf-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products, brands and more" className="h-11 w-full px-3 text-sm outline-none" />
        <button type="submit" className="px-4 text-gray-600 hover:text-green-700" aria-label="Search"><FiSearch className="h-5 w-5" /></button>
      </form>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button to="/"><FiHome aria-hidden /> Go to home</Button>
        <Button to="/help" variant="outline"><FiHelpCircle aria-hidden /> Help centre</Button>
      </div>

      <section aria-labelledby="nf-cats" className="mt-12 text-left">
        <h2 id="nf-cats" className="mb-4 text-center text-lg font-semibold text-gray-900">Popular categories</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {isLoading
            ? Array.from({ length: 6 }, (_, i) => (
                <li key={i} className="flex flex-col items-center gap-2"><Skeleton className="aspect-square w-full rounded-full" /><Skeleton className="h-3 w-12" /></li>
              ))
            : (cats || []).slice(0, 6).map((c) => (
                <li key={c._id}>
                  <Link to={`/category/${c.slug}`} className="group flex flex-col items-center gap-2 text-center">
                    <span className="block aspect-square w-full overflow-hidden rounded-full border border-gray-200 bg-white">
                      <Img src={c.image} alt="" w={200} className="h-full w-full object-cover transition group-hover:scale-105" />
                    </span>
                    <span className="text-xs font-medium text-gray-800 group-hover:text-green-700">{c.name}</span>
                  </Link>
                </li>
              ))}
        </ul>
      </section>
    </div>
  );
}
