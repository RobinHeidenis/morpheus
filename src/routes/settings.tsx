import { isValidHttpUrl, useVueTorrentUrl } from "@/hooks/use-vuetorrent-url";
import { createFileRoute } from "@tanstack/react-router";
import { useId, useState } from "react";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  const inputId = useId();
  const [savedUrl, setSavedUrl] = useVueTorrentUrl();
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const value = draft ?? savedUrl;
  const invalid = value.trim() !== "" && !isValidHttpUrl(value);

  return (
    <main className="mx-auto p-4 text-ctp-peach xl:w-1/2">
      <h1 className="text-center text-6xl text-ctp-peach">Settings</h1>
      <form
        className="mt-8 flex flex-col gap-3 rounded-lg border border-ctp-peach p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (invalid) return;
          setSavedUrl(value.trim());
          setDraft(null);
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        }}
      >
        <label htmlFor={inputId} className="text-xl">
          VueTorrent URL
        </label>
        <p className="text-sm text-ctp-subtext0">
          Adds an "Add to VueTorrent" button to download pages that opens your
          VueTorrent with the add-torrent dialog ready. Saved in this browser
          only.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={inputId}
            type="url"
            inputMode="url"
            placeholder="https://qbit.example.com"
            value={value}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-lg border border-ctp-peach bg-transparent p-2 text-ctp-peach focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ctp-peach"
          />
          <button
            type="submit"
            disabled={invalid}
            className="cursor-pointer rounded-lg border border-ctp-green px-5 py-2 text-ctp-green disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saved ? "Saved!" : "Save"}
          </button>
        </div>
        {invalid && (
          <p className="text-sm text-ctp-red">
            Enter a full URL starting with http:// or https://
          </p>
        )}
      </form>
    </main>
  );
}
