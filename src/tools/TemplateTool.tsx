import { useState } from "react";

const TemplateTool = () => {
  const [count, setCount] = useState(0);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 rounded-lg bg-muted p-8 text-foreground shadow-sm">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">Template Tool</h1>
        <p className="text-muted-foreground">
          Use this page as a starting point for building new tools. The button
          below increments a simple counter so you can verify client-side
          interactivity.
        </p>
      </header>

      <section className="flex flex-col items-start gap-4">
        <p className="text-lg">
          Current count:
          <span className="ml-2 rounded-md bg-background px-3 py-1 font-mono text-base">
            {count}
          </span>
        </p>
        <button
          type="button"
          className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          onClick={() => setCount((value) => value + 1)}
        >
          Increment counter
        </button>
      </section>
    </div>
  );
};

export default TemplateTool;
