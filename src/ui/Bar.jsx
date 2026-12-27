import { Fragment } from 'react'

const icon = 'size-[22px] fill-none stroke-current'
export default function Bar({ trail, theme, onTheme, onSearch, children }) {
  return (
    <header className="bar fixed top-0 left-0 z-10 flex items-start justify-between">
      <nav aria-label="Where you are" className="min-w-0 pt-2.5">
        <ol className="m-0 flex list-none flex-wrap items-center p-0 text-[16px] leading-6">
          {trail.map((t, i) => (
            <Fragment key={t.label + i}>
              {i > 0 && <li aria-hidden="true" className="mx-2 size-[5px] rotate-45 bg-gold" />}
              <li>{i === trail.length - 1
                ? <span aria-current="page" className="inline-block py-1 text-ink">{t.label}</span>
                : <button onClick={t.go} className="py-1 text-ink-2">{t.label}</button>}</li>
            </Fragment>
          ))}
        </ol>
      </nav>
      <div className="-mr-2.5 flex shrink-0 text-ink-2">
        <button onClick={onSearch} aria-label="Find a lesson" className="grid size-11 place-items-center"><svg viewBox="0 0 24 24" className={icon} strokeWidth="1.6" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg></button>
        <button onClick={onTheme} aria-label={theme === 'night' ? 'Use the light theme' : 'Use the dark theme'} className="grid size-11 place-items-center">
          <svg viewBox="0 0 24 24" className={icon} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {theme === 'night' ? <><circle cx="12" cy="12" r="4.4" /><path d="M12 2v2.4M12 19.600V22M2 12h2.400M19.600 12H22M5 5l1.600 1.600M17.400 17.400 19 19M19 5l-1.600 1.600M6.600 17.400 5 19" /></> : <path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" />}
          </svg>
        </button>
      </div>
      {children}
    </header>
  )
}
