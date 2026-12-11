
import ChatWorkspace from "@/components/dashboard/chat-workspace";
import DocumentLibrary from "@/components/dashboard/dashboard-library";



export default function DashboardPage() {
  const pipeline = [
    {
      number: "01",
      name: "Ingestion",
      detail: "Extract content from PDF documents.",
      output: "RAW TEXT",
    },
    {
      number: "02",
      name: "Chunking",
      detail: "Split content into smaller passages.",
      output: "TEXT CHUNKS",
    },
    {
      number: "03",
      name: "Embedding",
      detail: "Convert passages into vector representations.",
      output: "VECTOR DATA",
    },
    {
      number: "04",
      name: "Retrieval",
      detail: "Find relevant passages for each query.",
      output: "TOP-K CONTEXT",
    },
    {
      number: "05",
      name: "Generation",
      detail: "Generate answers grounded in retrieved context.",
      output: "GROUNDED ANSWER",
    },
  ];

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-200">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-12 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">

        {/* SYSTEM HEADER */}
        <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1017]">
          <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-blue-500/[0.08] blur-[110px]" />

          <div className="relative grid gap-10 p-6 sm:p-9 lg:grid-cols-[1.2fr_0.8fr] lg:p-11">

            <div className="flex flex-col justify-center">


              <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                Your knowledge.
                <br />
                <span className="text-blue-400">Connected to AI.</span>
              </h1>

             

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#knowledge-base"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-3 font-mono text-xs font-semibold text-white transition hover:bg-blue-400"
                >
                  EXPLORE KNOWLEDGE
                  <span>↓</span>
                </a>

                <a
                  href="#rag-architecture"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.025] px-5 py-3 font-mono text-xs text-slate-300 transition hover:border-blue-400/30 hover:text-white"
                >
                  VIEW ARCHITECTURE
                  <span>↗</span>
                </a>
              </div>
            </div>

            {/* TECHNICAL SYSTEM CARD */}
            <div className="flex flex-col justify-center">
              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#090d14]">
                <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-blue-400" />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      RAG / SYSTEM MODEL
                    </span>
                  </div>

                  <span className="font-mono text-[9px] text-slate-600">
                    ARCH_001
                  </span>
                </div>

                <div className="space-y-3 p-5 sm:p-6">
                  <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-4">
                    <div className="mb-2 font-mono text-[9px] uppercase tracking-wider text-slate-500">
                      Knowledge source
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-red-400/10 font-mono text-[10px] text-red-300">
                        PDF
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-200">
                          Your documents
                        </p>
                        <p className="font-mono text-[9px] text-slate-500">
                          PRIVATE KNOWLEDGE
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className="h-5 w-px bg-gradient-to-b from-blue-400/50 to-blue-400/10" />
                  </div>

                  <div className="rounded-lg border border-blue-400/20 bg-blue-400/[0.06] p-4">
                    <div className="mb-2 font-mono text-[9px] uppercase tracking-wider text-blue-300">
                      Retrieval engine
                    </div>
                    <p className="text-sm font-semibold text-white">
                      Semantic search
                    </p>
                    <p className="mt-1 text-[10px] leading-5 text-slate-500">
                      Query embeddings → relevant document chunks
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <div className="h-5 w-px bg-gradient-to-b from-blue-400/50 to-blue-400/10" />
                  </div>

                  <div className="rounded-lg border border-violet-400/20 bg-violet-400/[0.05] p-4">
                    <div className="mb-2 font-mono text-[9px] uppercase tracking-wider text-violet-300">
                      Language model
                    </div>
                    <p className="text-sm font-semibold text-white">
                      Grounded generation
                    </p>
                    <p className="mt-1 text-[10px] leading-5 text-slate-500">
                      Retrieved context → answer + citations
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/[0.07] px-5 py-3">
                  <p className="font-mono text-[9px] text-slate-600">
                    INPUT → RETRIEVE → AUGMENT → GENERATE
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* RAG EXPLAINER */}
        <section id="rag-architecture" className="scroll-mt-8 space-y-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>


              <h2 className="text-2xl font-semibold tracking-tight text-white">
                How RAG works
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                A look inside the pipeline that transforms static documents
                into context-aware AI responses.
              </p>
            </div>

            <span className="font-mono text-[10px] text-slate-600">
              DOCUMENT → KNOWLEDGE → ANSWER
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {pipeline.map((step, index) => (
              <div
                key={step.number}
                className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#0d1017] p-5 transition hover:border-blue-400/25"
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="font-mono text-2xl font-semibold text-blue-400/80">
                    {step.number}
                  </span>

                  {index !== pipeline.length - 1 && (
                    <span className="font-mono text-xs text-slate-700">
                      →
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-semibold text-white">
                  {step.name}
                </h3>

                <p className="mt-2 min-h-[48px] text-xs leading-5 text-slate-500">
                  {step.detail}
                </p>

                <div className="mt-5 border-t border-white/[0.07] pt-3">
                  <p className="font-mono text-[9px] tracking-wider text-blue-300/70">
                    {step.output}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#0d1017] p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Without RAG
                </p>
                <p className="text-sm leading-6 text-slate-400">
                  A language model answers using its existing learned
                  knowledge. It may not know the contents of your private files.
                </p>
              </div>

              <div className="border-t border-white/[0.07] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-blue-400">
                  With RAG
                </p>
                <p className="text-sm leading-6 text-slate-300">
                  Relevant passages are retrieved from your documents and
                  supplied as context so the model can answer using your data.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* KNOWLEDGE BASE */}
        <section id="knowledge-base" className="scroll-mt-8 border-t border-white/[0.07] pt-8">
          <DocumentLibrary />
        </section>

        {/* GENERATION INTERFACE */}
        <section id="generation-interface" className="scroll-mt-8 border-t border-white/[0.07] pt-8">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>


              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Query your knowledge.
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Ask questions. Retrieve relevant context. Get grounded answers.
              </p>
            </div>


          </div>

          <div className="min-h-[650px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1017]">
            <ChatWorkspace />
          </div>
        </section>



      </div>
    </div>
  );
}

