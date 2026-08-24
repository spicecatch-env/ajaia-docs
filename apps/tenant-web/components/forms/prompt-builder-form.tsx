"use client";

import { useState } from "react";

export function PromptBuilderForm() {
  const [prompt, setPrompt] = useState("Create a lead qualification workflow with stage-based permissions.");

  return (
    <section className="panel">
      <h2>Prompt Builder</h2>
      <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={8} />
      <button type="button">Generate Module</button>
    </section>
  );
}
