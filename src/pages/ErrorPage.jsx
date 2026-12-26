import { useRouteError, isRouteErrorResponse } from "react-router-dom";

/** Route-level error boundary: never show a blank screen. */
export default function ErrorPage() {
  const error = useRouteError();
  const chunkFailed = /Failed to fetch dynamically imported module|Importing a module script failed/i.test(String(error?.message));
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 p-6 text-center">
      <img src="/favicon.svg" alt="" className="h-12 w-12" />
      <h1 className="text-2xl font-bold text-gray-900">{chunkFailed ? "A new version is available" : "Something went wrong"}</h1>
      <p className="max-w-md text-sm text-gray-600">
        {chunkFailed
          ? "We updated the store while you were browsing. Reload to get the latest version."
          : isRouteErrorResponse(error)
            ? `${error.status} ${error.statusText}`
            : "An unexpected error occurred. Our team has been notified."}
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
          Reload
        </button>
        <a href="/" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50">
          Go home
        </a>
      </div>
    </div>
  );
}
