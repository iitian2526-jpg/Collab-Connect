"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#080808] p-6 font-sans text-white">
        <div className="max-w-md rounded-xl border border-[#C8102E]/45 bg-[#171717] p-6 text-center">
          <h1 className="text-xl font-bold text-white">
            CollabConnect Recovered From a Critical Error
          </h1>
          <p className="mt-2 text-xs text-[#A5A5A5]">
            Please retry loading the application.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E62429]"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
