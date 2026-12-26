import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay, FiTruck, FiRotateCcw, FiShield, FiDollarSign, FiArrowRight } from "react-icons/fi";
import { useHomeQuery, useProductsQuery } from "../api/catalog.js";
import { useConfigQuery } from "../api/auth.js";
import { ErrorState, Img, SectionTitle, Skeleton } from "../components/ui/index.jsx";
import { ProductRail } from "../components/product/ProductCard.jsx";
import Seo from "../lib/seo.jsx";
import { cn, money, recent } from "../lib/format.js";

const prefersReducedMotion = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/** Internal links use the router; absolute URLs open normally. */
function SmartLink({ to, className, children, ...rest }) {
  if (!to) return <div className={className}>{children}</div>;
  if (/^https?:\/\//i.test(to)) {
    return (
      <a href={to} className={className} rel="noopener" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className} {...rest}>
      {children}
    </Link>
  );
}

// ---------------------------------------------------------------- Hero carousel
function HeroCarousel({ banners }) {
  const [{ reduced, plugins }] = useState(() => {
    const r = prefersReducedMotion();
    return { reduced: r, plugins: [Autoplay({ delay: 5000, playOnInit: !r, stopOnInteraction: false, stopOnFocusIn: false })] };
  });
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: banners.length > 1 }, plugins);
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(reduced);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi]);

  // Autoplay runs only when the user hasn't paused it and the pointer/focus isn't inside the carousel.
  useEffect(() => {
    const ap = emblaApi?.plugins()?.autoplay;
    if (!ap) return;
    if (paused || hovered) ap.stop();
    else ap.play();
  }, [emblaApi, paused, hovered]);

  const go = useCallback(
    (fn) => {
      if (!emblaApi) return;
      fn(emblaApi);
      emblaApi.plugins()?.autoplay?.reset();
    },
    [emblaApi]
  );

  if (!banners.length) return null;
  const many = banners.length > 1;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative overflow-hidden rounded-xl bg-gray-200"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go((a) => a.scrollPrev(reduced));
        if (e.key === "ArrowRight") go((a) => a.scrollNext(reduced));
      }}
    >
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex touch-pan-y">
          {banners.map((b, i) => (
            <div
              key={b._id}
              className="relative min-w-0 shrink-0 grow-0 basis-full"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${banners.length}: ${b.title}`}
              inert={i !== selected || undefined}
            >
              <SmartLink to={b.link} className="group relative block aspect-[16/9] sm:aspect-[16/6] lg:aspect-[16/5]">
                <Img
                  src={b.image}
                  alt=""
                  w={1600}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" aria-hidden />
                <div className="absolute inset-y-0 left-0 flex max-w-[80%] flex-col justify-center gap-2 px-5 sm:max-w-lg sm:gap-3 sm:px-12">
                  <h2 className="text-xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl">{b.title}</h2>
                  {b.subtitle && <p className="text-sm text-white/90 sm:text-lg">{b.subtitle}</p>}
                  {b.link && (
                    <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-gray-900 transition group-hover:bg-green-50 sm:px-4 sm:py-2">
                      {b.cta || "Shop now"} <FiArrowRight aria-hidden />
                    </span>
                  )}
                </div>
              </SmartLink>
            </div>
          ))}
        </div>
      </div>

      {many && (
        <>
          <button
            type="button"
            onClick={() => go((a) => a.scrollPrev(reduced))}
            aria-label="Previous slide"
            className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gray-900 shadow hover:bg-white sm:flex"
          >
            <FiChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go((a) => a.scrollNext(reduced))}
            aria-label="Next slide"
            className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gray-900 shadow hover:bg-white sm:flex"
          >
            <FiChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1 sm:bottom-3">
            {banners.map((b, i) => (
              <button
                key={b._id}
                type="button"
                onClick={() => go((a) => a.scrollTo(i, reduced))}
                aria-label={`Go to slide ${i + 1}: ${b.title}`}
                aria-current={i === selected ? "true" : undefined}
                className="flex h-6 w-6 items-center justify-center"
              >
                <span className={cn("block h-2 rounded-full transition-all", i === selected ? "w-5 bg-white" : "w-2 bg-white/60")} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              className="ml-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
            >
              {paused ? <FiPlay className="h-3 w-3" /> : <FiPause className="h-3 w-3" />}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Sections
function CategoryTiles({ categories, loading }) {
  if (!loading && !categories?.length) return null;
  return (
    <section aria-labelledby="home-cats">
      <SectionTitle>
        <span id="home-cats">Shop by category</span>
      </SectionTitle>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
        {loading
          ? Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex flex-col items-center gap-2">
                <Skeleton className="aspect-square w-full max-w-28 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </li>
            ))
          : categories.map((c) => (
              <li key={c._id}>
                <Link to={`/category/${c.slug}`} className="group flex flex-col items-center gap-2 rounded-xl p-1 text-center">
                  <span className="block aspect-square w-full max-w-28 overflow-hidden rounded-full border border-gray-200 bg-white shadow-sm">
                    <Img src={c.image} alt="" w={300} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  </span>
                  <span className="text-xs font-medium text-gray-800 group-hover:text-green-700 sm:text-sm">{c.name}</span>
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}

function OfferGrid({ banners }) {
  if (!banners?.length) return null;
  return (
    <section aria-label="Offers">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {banners.map((b) => (
          <li key={b._id}>
            <SmartLink to={b.link} className="group relative block aspect-[2/1] overflow-hidden rounded-xl bg-gray-200">
              <Img src={b.image} alt="" w={800} className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="text-sm font-bold text-white sm:text-base">{b.title}</p>
                {b.subtitle && <p className="text-xs text-white/90 sm:text-sm">{b.subtitle}</p>}
              </div>
            </SmartLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Rail({ id, title, products, loading, to, accent }) {
  if (!loading && !products?.length) return null;
  return (
    <section aria-labelledby={id}>
      <SectionTitle
        action={
          to && (
            <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:underline">
              View all <FiArrowRight aria-hidden />
            </Link>
          )
        }
      >
        <span id={id} className={cn(accent && "text-red-600")}>
          {title}
        </span>
      </SectionTitle>
      <ProductRail products={products} loading={loading} />
    </section>
  );
}

function RecentlyViewed() {
  const [ids] = useState(() => recent.get().slice(0, 12));
  const { data, isLoading } = useProductsQuery({ ids: ids.join(","), limit: 12 }, { skip: !ids.length });
  const ordered = useMemo(() => {
    const byId = new Map((data?.items || []).map((p) => [String(p._id), p]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }, [data, ids]);
  if (!ids.length) return null;
  return <Rail id="home-recent" title="Recently viewed" products={ordered} loading={isLoading} />;
}

function TrustStrip() {
  const { data: config } = useConfigQuery();
  const threshold = config?.freeShippingThreshold ?? 49900;
  const items = [
    { icon: FiTruck, title: "Free delivery", text: `On orders over ${money(threshold)}` },
    { icon: FiRotateCcw, title: "Easy returns", text: "7-day hassle-free returns" },
    { icon: FiShield, title: "Secure payments", text: "UPI, cards & netbanking" },
    { icon: FiDollarSign, title: "Cash on delivery", text: "Pay when it arrives" },
  ];
  return (
    <section aria-label="Why shop with us" className="rounded-xl border border-gray-200 bg-white">
      <ul className="grid grid-cols-2 divide-gray-100 lg:grid-cols-4 lg:divide-x">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-gray-900">{title}</p>
              <p className="text-xs text-gray-500">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function siteJsonLd() {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: "ShopSphere",
        url: `${origin}/`,
        logo: `${origin}/favicon.svg`,
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: "ShopSphere",
        url: `${origin}/`,
        publisher: { "@id": `${origin}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${origin}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export default function Home() {
  const { data, isLoading, error, refetch } = useHomeQuery();
  const jsonLd = useMemo(() => siteJsonLd(), []);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-4 sm:space-y-10 sm:py-6">
      <Seo
        description="Shop fashion, electronics, home & kitchen, beauty and groceries from verified Indian sellers. Free delivery, easy returns, secure payments and cash on delivery."
        canonical="/"
        jsonLd={jsonLd}
      />
      <h1 className="sr-only">ShopSphere — online shopping for fashion, electronics, home and more</h1>

      {error ? (
        <ErrorState error={error} onRetry={refetch} title="We couldn't load the home page" />
      ) : (
        <>
          {isLoading ? <Skeleton className="aspect-[16/9] w-full rounded-xl sm:aspect-[16/6] lg:aspect-[16/5]" /> : <HeroCarousel banners={data?.banners?.hero || []} />}
          <CategoryTiles categories={data?.categories} loading={isLoading} />
          <Rail id="home-deals" title="Deals of the day" products={data?.deals} loading={isLoading} to="/deals" accent />
          {!isLoading && <OfferGrid banners={data?.banners?.offer} />}
          <Rail id="home-featured" title="Featured" products={data?.featured} loading={isLoading} />
          <Rail id="home-best" title="Best sellers" products={data?.bestSellers} loading={isLoading} to="/search?sort=popular" />
          <Rail id="home-new" title="New arrivals" products={data?.newArrivals} loading={isLoading} to="/search?sort=newest" />
        </>
      )}
      <RecentlyViewed />
      <TrustStrip />
    </div>
  );
}
