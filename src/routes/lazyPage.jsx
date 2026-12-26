import { lazy, Suspense } from "react";
import { PageLoader } from "../components/ui/index.jsx";

/** Loads a page only when it is first opened. Call it at module level, never inside a component. */
export function lazyPage(factory) {
  const Component = lazy(factory);
  return function Page(props) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Component {...props} />
      </Suspense>
    );
  };
}
