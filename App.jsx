import React, { useEffect, useMemo, useRef, useState } from "react";

// Prompt Enhancer — single-file React app with Tailwind classes
// No external packages required. Works in CodeSandbox/StackBlitz or any React host.
// Features: prompt optimizer, presets, save/share, token estimate, dark mode, export.

export default function App() {
  // UI State
  const [dark, setDark] = useState(true);
  const [raw, setRaw] = useState("");
  const [role, setRole] = useState("Expert Prompt Engineer");
  const [audience, setAudience] = useState("General users");
  const [task, setTask] = useState("Brainstorm ideas");
  const [tone, setTone] = useState("Clear and concise");
  const [style, setStyle] = useState("Structured, step-by-step");
  const [format, setFormat] = useState("Bulleted list");
  const [lang, setLang] = useState("English");
  const [length, setLength] = useState("Short");
  const [model, setModel] = useState("GPT-4/5 class");
  const [include, setInclude] = useState({
    examples: true,
    assumptions: false,
    askClarifying: true,
    constraints: true,
    citations: false,
    safety: true,
    reflect: true,
  });

  const [samples] = useState(
    /** Library presets the user can click to seed the builder */ [
      {
        id: "code-review",
        name: "Code Review (Python)",
        raw: "Review my Python function for readability and performance.",
        role: "Senior Python Engineer",
        audience: "Intermediate developers",
        task: "Review & suggest improvements",
        tone: "Direct and constructive",
        style: "Actionable, numbered points",
        format: "Checklist",
        lang: "English",
        length: "Medium",
        include: { examples: true, assumptions: false, askClarifying: true, constraints: true, citations: false, safety: true, reflect: true },
      },
      {
        id: "marketing-brief",
        name: "Marketing Brief",
        raw: "Create a launch brief for a new note-taking app for students.",
        role: "Product Marketing Manager",
        audience: "University students",
        task: "Create launch brief",
        tone: "Friendly and persuasive",
        style: "Template-driven with sections",
        format: "Markdown headings",
        lang: "English",
        length: "Long",
        include: { examples: true, assumptions: false, askClarifying: true, constraints: true, citations: false, safety: true, reflect: false },
      },
      {
        id: "bug-report",
        name: "Bug Reproduction Steps",
        raw: "App crashes when uploading a 20MB image on Android 14.",
        role: "QA Engineer",
        audience: "Mobile dev team",
        task: "Write reproducible bug report",
        tone: "Neutral and precise",
        style: "Steps + expected vs actual",
        format: "Numbered steps",
        lang: "English",
        length: "Short",
        include: { examples: false, assumptions: false, askClarifying: false, constraints: true, citations: false, safety: true, reflect: false },
      },
    ]
  );

  const [saved, setSaved] = useState(() => {
    try {
      const v = localStorage.getItem("pm.saved");
      return v ? JSON.parse(v) : [];
    } catch {
      return [];
    }
  });

  // URL hash share/load
  useEffect(() => {
    if (location.hash.startsWith("#pm=")) {
      try {
        const json = decodeURIComponent(atob(location.hash.slice(4)));
        const s = JSON.parse(json);
        if (s && s.__pm) {
          setRaw(s.raw || "");
          setRole(s.role || role);
          setAudience(s.audience || audience);
          setTask(s.task || task);
          setTone(s.tone || tone);
          setStyle(s.style || style);
          setFormat(s.format || format);
          setLang(s.lang || lang);
          setLength(s.length || length);
          setModel(s.model || model);
          setInclude({ ...include, ...(s.include || {}) });
        }
      } catch {}
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const tokenEstimate = useMemo(() => {
    // very rough: 1 token ≈ 0.75 words; words ≈ chars/5; do both and average
    const text = [raw, role, audience, task, tone, style, format, lang].join(" ");
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const est1 = Math.round(words / 0.75);
    const est2 = Math.round((text.length / 5) / 0.75);
    return Math.max(10, Math.round((est1 + est2) / 2));
  }, [raw, role, audience, task, tone, style, format, lang]);

  const enhanced = useMemo(() => buildPrompt({ raw, role, audience, task, tone, style, format, lang, length, include, model }), [raw, role, audience, task, tone, style, format, lang, length, include, model]);

  function handleSave() {
    const entry = {
      id: crypto.randomUUID(),
      name: raw.slice(0, 40) || `${task} — ${new Date().toLocaleString()}`,
      state: { raw, role, audience, task, tone, style, format, lang, length, include, model, __pm: true },
      ts: Date.now(),
    };
    const next = [entry, ...saved].slice(0, 50);
    setSaved(next);
    localStorage.setItem("pm.saved", JSON.stringify(next));
  }

  function handleLoad(item) {
    const s = item.state;
    setRaw(s.raw || "");
    setRole(s.role || "");
    setAudience(s.audience || "");
    setTask(s.task || "");
    setTone(s.tone || "");
    setStyle(s.style || "");
    setFormat(s.format || "");
    setLang(s.lang || "English");
    setLength(s.length || "Short");
    setInclude({ ...include, ...(s.include || {}) });
    setModel(s.model || "GPT-4/5 class");
  }

  function handleShare() {
    const payload = { raw, role, audience, task, tone, style, format, lang, length, include, model, __pm: true };
    const hash = btoa(encodeURIComponent(JSON.stringify(payload)));
    const url = `${location.origin}${location.pathname}#pm=${hash}`;
    navigator.clipboard.writeText(url);
    alert("Shareable link copied to clipboard!");
  }

  function handleExport() {
    const blob = new Blob([enhanced], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enhanced-prompt-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function copy(text) {
    navigator.clipboard.writeText(text);
  }

  // Keyboard shortcut: Ctrl/Cmd+Enter to enhance focus result area
  const outRef = useRef(null);
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        outRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`min-h-screen ${dark ? "bg-zinc-950 text-zinc-100" : "bg-zinc-50 text-zinc-900"}`}>
      <header className="sticky top-0 z-10 backdrop-blur border-b border-zinc-800/50 bg-black/30 dark:bg-black/30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <Logo />
          <div className="text-xs sm:text-sm opacity-80">Prompt Enhancer — PromptMaxer-style</div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setDark(v => !v)} className="px-3 py-1.5 rounded-xl border border-zinc-700 hover:border-zinc-500 text-xs">
              {dark ? "Light" : "Dark"} mode
            </button>
            <button onClick={handleShare} className="px-3 py-1.5 rounded-xl border border-zinc-700 hover:border-zinc-500 text-xs">Share</button>
            <button onClick={handleExport} className="px-3 py-1.5 rounded-xl border border-zinc-700 hover:border-zinc-500 text-xs">Export .txt</button>
            <a href="#" onClick={(e)=>{e.preventDefault(); handleSave();}} className="px-3 py-1.5 rounded-xl border border-zinc-700 hover:border-zinc-500 text-xs">Save</a>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: input builder */}
        <section className="lg:col-span-2 space-y-4">
          <Card title="Your rough idea">
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder="Describe what you want the AI to do…\nExample: \n‘Summarize this research paper for a non-technical audience and extract 5 action items.’"
              className="w-full h-40 p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              <Field label="Role"><input value={role} onChange={e=>setRole(e.target.value)} className="inp"/></Field>
              <Field label="Audience"><input value={audience} onChange={e=>setAudience(e.target.value)} className="inp"/></Field>
              <Field label="Task"><input value={task} onChange={e=>setTask(e.target.value)} className="inp"/></Field>
              <Field label="Tone"><input value={tone} onChange={e=>setTone(e.target.value)} className="inp"/></Field>
              <Field label="Style"><input value={style} onChange={e=>setStyle(e.target.value)} className="inp"/></Field>
              <Field label="Output format">
                <select value={format} onChange={e=>setFormat(e.target.value)} className="inp">
                  {['Bulleted list','Numbered steps','Markdown headings','Checklist','JSON object','Freeform paragraph'].map(x=> <option key={x}>{x}</option>)}
                </select>
              </Field>
              <Field label="Language">
                <select value={lang} onChange={e=>setLang(e.target.value)} className="inp">
                  {["English","हिन्दी (Hindi)","ಕನ್ನಡ (Kannada)","Deutsch","Español","Français"].map(x=> <option key={x}>{x}</option>)}
                </select>
              </Field>
              <Field label="Length">
                <select value={length} onChange={e=>setLength(e.target.value)} className="inp">
                  {["Very short","Short","Medium","Long","As needed"].map(x=> <option key={x}>{x}</option>)}
                </select>
              </Field>
            </div>

            <div className="grid sm:grid-cols-3 gap-2 mt-2">
              <Check label="Include concise examples" v={include.examples} set={v=>setInclude(s=>({...s, examples:v}))}/>
              <Check label="Avoid assumptions" v={include.assumptions} set={v=>setInclude(s=>({...s, assumptions:v}))}/>
              <Check label="Ask clarifying questions first" v={include.askClarifying} set={v=>setInclude(s=>({...s, askClarifying:v}))}/>
              <Check label="State constraints/criteria" v={include.constraints} set={v=>setInclude(s=>({...s, constraints:v}))}/>
              <Check label="Request citations if applicable" v={include.citations} set={v=>setInclude(s=>({...s, citations:v}))}/>
              <Check label="Follow safety & refusal rules" v={include.safety} set={v=>setInclude(s=>({...s, safety:v}))}/>
              <Check label="Reflect & improve before final" v={include.reflect} set={v=>setInclude(s=>({...s, reflect:v}))}/>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              <Field label="Target model">
                <select value={model} onChange={e=>setModel(e.target.value)} className="inp">
                  {["GPT-4/5 class","Claude 3.x","Gemini 1.5","Local LLM"].map(x=> <option key={x}>{x}</option>)}
                </select>
              </Field>
              <div className="text-sm opacity-80 flex items-center">≈ {tokenEstimate.toLocaleString()} tokens (very rough)</div>
            </div>

            <div className="flex gap-2 mt-4">
              <button onClick={()=>copy(enhanced)} className="btn">Copy Optimized Prompt</button>
              <button onClick={handleExport} className="btn">Export .txt</button>
              <button onClick={handleShare} className="btn">Share Link</button>
            </div>
          </Card>

          <Card title="Optimized prompt" subtitle="Use this directly in your favorite AI model.">
            <textarea ref={outRef} readOnly value={enhanced} className="w-full h-72 p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800 font-mono text-sm"/>
            <div className="flex gap-2 mt-3">
              <button onClick={()=>copy(enhanced)} className="btn">Copy</button>
              <button onClick={handleExport} className="btn">Export .txt</button>
            </div>
          </Card>
        </section>

        {/* Right column: presets + saved */}
        <aside className="space-y-4">
          <Card title="Prompt Library" subtitle="Click to load a preset, then customize.">
            <div className="grid gap-2">
              {samples.map(s => (
                <button key={s.id} onClick={()=>{ setRaw(s.raw); setRole(s.role); setAudience(s.audience); setTask(s.task); setTone(s.tone); setStyle(s.style); setFormat(s.format); setLang(s.lang); setLength(s.length); setInclude(s.include); }}
                        className="w-full text-left p-3 rounded-xl border border-zinc-800 hover:border-emerald-500/60">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs opacity-70 line-clamp-2">{s.raw}</div>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Saved (local)" subtitle="Stored in your browser — up to 50.">
            {saved.length === 0 && <div className="text-sm opacity-70">No saved prompts yet. Click “Save” in the header after crafting one.</div>}
            <div className="space-y-2">
              {saved.map(item => (
                <div key={item.id} className="p-3 rounded-xl border border-zinc-800">
                  <div className="flex items-center gap-2">
                    <div className="font-medium text-sm flex-1 truncate">{item.name}</div>
                    <button className="text-xs underline" onClick={()=>handleLoad(item)}>Load</button>
                    <button className="text-xs underline opacity-70" onClick={()=>{
                      const next = saved.filter(s => s.id !== item.id);
                      setSaved(next);
                      localStorage.setItem("pm.saved", JSON.stringify(next));
                    }}>Delete</button>
                  </div>
                  <div className="text-[11px] opacity-60 mt-1">{new Date(item.ts).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Tips">
            <ul className="list-disc pl-5 text-sm space-y-2 opacity-90">
              <li>Use <span className="font-mono">Ctrl/⌘ + Enter</span> to jump to the optimized prompt.</li>
              <li>Share links encode your settings in the URL hash; no server needed.</li>
              <li>Start with a role and audience; then add constraints and examples.</li>
            </ul>
          </Card>
        </aside>
      </main>

      <footer className="max-w-6xl mx-auto px-4 py-10 text-xs opacity-70">
        <div>
          Built for you — single-file React app. No backend required. Add your own branding or hook it to APIs.
        </div>
      </footer>

      <style>{`
        .inp{ @apply w-full px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500; }
        .btn{ @apply px-3 py-2 rounded-xl border border-zinc-700 hover:border-emerald-500/60; }
      `}</style>
    </div>
  );
}

function Card({ title, subtitle, children }){
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
      {title && (
        <div className="mb-2">
          <div className="text-sm font-semibold tracking-wide">{title}</div>
          {subtitle && <div className="text-xs opacity-60">{subtitle}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

function Field({ label, children }){
  return (
    <label className="text-sm">
      <div className="mb-1 opacity-75">{label}</div>
      {children}
    </label>
  );
}

function Check({ label, v, set }){
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={v} onChange={e=>set(e.target.checked)} className="accent-emerald-500"/> {label}
    </label>
  );
}

function Logo(){
  return (
    <div className="flex items-center gap-2">
      <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500"/>
      <div className="font-semibold">PromptMaxer-like</div>
    </div>
  );
}

function buildPrompt({ raw, role, audience, task, tone, style, format, lang, length, include, model }){
  const lines = [];
  if (role) lines.push(`You are ${role}.`);
  if (audience) lines.push(`Your target audience: ${audience}.`);
  if (task) lines.push(`Primary task: ${task}.`);
  if (tone) lines.push(`Tone: ${tone}.`);
  if (style) lines.push(`Writing style: ${style}.`);
  if (length) lines.push(`Desired length: ${length}.`);
  if (format) lines.push(`Output format: ${format}.`);
  if (lang) lines.push(`Respond in: ${lang}.`);
  if (include.constraints) lines.push(`Constraints: be specific, avoid fluff, minimize repetition.`);
  if (include.assumptions) lines.push(`Do not make assumptions; if missing info, state what is needed.`);
  if (include.askClarifying) lines.push(`Before answering, ask clarifying questions if the task is ambiguous.`);
  if (include.citations) lines.push(`Cite reputable sources when relevant.`);
  if (include.safety) lines.push(`Follow safety policies and refuse unsafe requests.`);
  if (include.reflect) lines.push(`Before final answer, reflect briefly and correct obvious errors.`);
  if (include.examples) {
    lines.push("Example format:");
    lines.push("- Example 1: <short, relevant example>");
    lines.push("- Example 2: <short, relevant example>");
  }

  const system = `SYSTEM\n${lines.join("\n")}`;
  const user = `USER\n${raw || "(Describe the input/task here)"}`;
  const modelHint = model ? `\n\n(Model target: ${model})` : "";

  return `${system}\n\n${user}${modelHint}`.trim();
}
