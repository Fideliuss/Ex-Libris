// classes écrites en entier : Tailwind ne les trouve pas si elles sont composées
const STATUS_STYLES = {
  'to-read': { text: 'text-ring-toread', dot: 'border-ring-toread bg-ring-toread', line: 'bg-ring-toread' },
  reading: { text: 'text-ring-reading', dot: 'border-ring-reading bg-ring-reading', line: 'bg-ring-reading' },
  read: { text: 'text-library', dot: 'border-library bg-library', line: 'bg-library' },
}

// Frise « acheté, commencé, terminé » (voir lib/readingJourney.js).
export default function ReadingJourney({ journey, status }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES['to-read']
  return (
    <section className="rounded-xl bg-brass/10 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em]">Ma lecture</h2>
        {journey.summary && (
          <p className={`font-serif text-base italic ${style.text}`}>{journey.summary}</p>
        )}
      </div>
      <ol className="mt-4 flex">
        {journey.steps.map((step, i) => (
          <li key={step.key} className="relative flex flex-1 flex-col gap-1 pr-2">
            {i < journey.steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-3.5 -right-0.5 top-1.5 h-0.5 ${
                  step.state === 'pending' ? 'bg-ink/10' : style.line
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative mb-1 h-3.5 w-3.5 rounded-full border-2 ${
                step.state === 'done' ? style.dot : 'border-dashed border-ink/40 bg-card'
              }`}
            />
            <span className="text-xs text-ink/70">{step.label}</span>
            <span className={`text-sm ${step.state === 'done' ? 'font-semibold' : 'text-ink/70'}`}>
              {step.text}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
