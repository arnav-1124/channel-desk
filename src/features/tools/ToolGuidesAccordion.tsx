import { useState } from 'react';
import { ChevronDown, HelpCircle, Info, ListChecks } from 'lucide-react';
import type { ToolDefinition } from '@/lib/toolCatalog';

/**
 * Clean collapsible transparency panels for every tool page with smooth GPU grid-row transitions.
 */
export function ToolGuidesAccordion({ tool }: { tool: ToolDefinition }) {
  const [openKey, setOpenKey] = useState<'source' | 'howto' | 'faq' | null>(null);
  const toggle = (key: 'source' | 'howto' | 'faq') => setOpenKey((prev) => (prev === key ? null : key));

  return (
    <section className="rounded-xl border border-border bg-card/90 divide-y divide-border overflow-hidden text-xs">
      <div>
        <button
          type="button"
          aria-expanded={openKey === 'source'}
          onClick={() => toggle('source')}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-accent/50 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 font-medium text-foreground">
            <Info className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            Data Source &amp; Accuracy Note
          </span>
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
              openKey === 'source' ? 'rotate-180 text-foreground' : ''
            }`}
          />
        </button>
        <div className="cd-accordion" data-open={openKey === 'source' ? 'true' : 'false'}>
          <div>
            <div className="px-4 pb-3.5 pt-0.5 text-muted-foreground leading-relaxed">
              {tool.accuracyNote}
            </div>
          </div>
        </div>
      </div>

      <div>
        <button
          type="button"
          aria-expanded={openKey === 'howto'}
          onClick={() => toggle('howto')}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-accent/50 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 font-medium text-foreground">
            <ListChecks className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            How to Use {tool.name}
            <span className="text-[0.625rem] font-mono text-muted-foreground">({tool.howTo.length} steps)</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
              openKey === 'howto' ? 'rotate-180 text-foreground' : ''
            }`}
          />
        </button>
        <div className="cd-accordion" data-open={openKey === 'howto' ? 'true' : 'false'}>
          <div>
            <div className="px-4 pb-4 pt-0.5">
              <ol className="list-decimal pl-5 space-y-1.5 text-muted-foreground leading-relaxed">
                {tool.howTo.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      <div>
        <button
          type="button"
          aria-expanded={openKey === 'faq'}
          onClick={() => toggle('faq')}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-accent/50 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 font-medium text-foreground">
            <HelpCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            Frequently Asked Questions
            <span className="text-[0.625rem] font-mono text-muted-foreground">({tool.faq.length})</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
              openKey === 'faq' ? 'rotate-180 text-foreground' : ''
            }`}
          />
        </button>
        <div className="cd-accordion" data-open={openKey === 'faq' ? 'true' : 'false'}>
          <div>
            <div className="px-4 pb-4 pt-0.5 space-y-2.5">
              {tool.faq.map((item) => (
                <div key={item.q} className="space-y-0.5">
                  <h3 className="font-semibold text-foreground">{item.q}</h3>
                  <p className="text-muted-foreground leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
