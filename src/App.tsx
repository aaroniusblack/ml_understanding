import { Suspense, useEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { GROUPS, MODULES } from './modules'
import { Button } from './components/ui/button'
import { Segmented } from './components/controls'
import { cn } from './lib/utils'
import { IDS, routeFocus, useIsDesktop } from './lib/a11y'
import { useLocale, useT, type Locale } from './i18n'

const EASE = [0.25, 1, 0.5, 1] as const // ease-out-quart
const NAV_ID = 'module-nav'
const fromHash = () => (MODULES.some((m) => m.id === location.hash.slice(1)) ? location.hash.slice(1) : 'sandbox')
const focusPanel = () => document.getElementById(IDS.panelTitle)?.focus()
const groupId = (g: string) => `nav-${g}`

/** EN | DE switch. The visible code is hidden from screen readers, which hear the language's own name instead. */
function LanguageSwitch() {
  const t = useT()
  const { locale, setLocale } = useLocale()
  const option = (value: Locale, code: string, name: string) => ({
    value,
    label: (
      <>
        <span aria-hidden>{code}</span>
        <span className="sr-only" lang={value}>
          {name}
        </span>
      </>
    ),
  })
  return <Segmented label={t.app.language} value={locale} onChange={setLocale} options={[option('en', 'EN', 'English'), option('de', 'DE', 'Deutsch')]} />
}

function Wordmark() {
  return (
    <h1 className="text-title font-bold tracking-tight">
      Vector Space <span className="text-primary">Lab</span>
    </h1>
  )
}

export default function App() {
  const t = useT()
  const [id, setId] = useState(fromHash)
  const [navOpen, setNavOpen] = useState(false)
  const isDesktop = useIsDesktop()
  const drawer = !isDesktop
  const idRef = useRef(id)
  idRef.current = id
  const menuButton = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const on = () => {
      const next = fromHash()
      if (next !== idRef.current) routeFocus.pending = true // user navigation: the next panel takes focus
      setNavOpen(false)
      setId(next)
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const mod = MODULES.find((m) => m.id === id)!
  const title = t.app.titles[mod.id]
  useEffect(() => {
    document.title = `${title} · ${t.app.name}`
  }, [title, t])

  // Mobile drawer: focus the current page link on open, Escape closes and returns focus to the menu button.
  useEffect(() => {
    if (!navOpen || !drawer) return
    nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setNavOpen(false)
      menuButton.current?.focus()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [navOpen, drawer])

  const skip = (e: MouseEvent) => {
    e.preventDefault() // the hash is the router; jumping to #controls would change module
    setNavOpen(false)
    focusPanel()
  }

  return (
    <MotionConfig reducedMotion="user">
      <a
        href={`#${IDS.panel}`}
        onClick={skip}
        className="fixed top-sm left-sm z-50 flex h-8 -translate-y-[200%] items-center rounded-md bg-primary px-sm font-semibold text-primary-foreground focus-visible:translate-y-0"
      >
        {t.app.skip}
      </a>
      <div className="flex h-full max-md:flex-col">
        <header className="flex h-12 shrink-0 items-center gap-xs border-b border-sidebar-border bg-sidebar px-xs text-sidebar-foreground md:hidden">
          <Button ref={menuButton} size="icon" variant="ghost" aria-label={t.app.modules} aria-expanded={navOpen} aria-controls={NAV_ID} onClick={() => setNavOpen(!navOpen)}>
            {navOpen ? <X aria-hidden /> : <Menu aria-hidden />}
          </Button>
          <Wordmark />
        </header>
        <nav
          ref={nav}
          id={NAV_ID}
          aria-label={t.app.modules}
          className={cn(
            'flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-sm py-md text-sidebar-foreground',
            'max-md:fixed max-md:top-12 max-md:bottom-0 max-md:left-0 max-md:z-30 max-md:overscroll-contain max-md:transition-[translate] max-md:duration-200 max-md:ease-out-quart',
            // visibility flips instantly on open (so focus can move in) and only after the slide-out on close
            !navOpen && 'max-md:invisible max-md:-translate-x-full max-md:transition-[translate,visibility]',
          )}
        >
          <div className="mb-lg flex flex-col px-xs max-md:hidden">
            <Wordmark />
            <div className="text-label text-muted-foreground">{t.app.tagline}</div>
          </div>
          <div className="flex flex-1 flex-col gap-md overflow-y-auto">
            {GROUPS.map((g) => (
              <div key={g} className="flex flex-col">
                <div id={groupId(g)} className="type-eyebrow px-xs pb-xs">
                  {t.app.groups[g]}
                </div>
                <ul aria-labelledby={groupId(g)} className="flex flex-col">
                  {MODULES.filter((m) => m.group === g).map((m) => (
                    <li key={m.id}>
                      <a
                        href={`#${m.id}`}
                        aria-current={m.id === id ? 'page' : undefined}
                        onClick={() => {
                          if (!navOpen) return
                          setNavOpen(false)
                          if (m.id === id) focusPanel() // no hashchange, so hand focus over here
                        }}
                        className={cn(
                          'relative isolate flex items-center gap-xs rounded-md px-xs py-xs leading-5 transition-colors duration-150 focus-visible:-outline-offset-2',
                          m.id === id ? 'text-sidebar-accent-foreground' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {m.id === id && <motion.span layoutId="nav-active" className="absolute inset-0 -z-10 rounded-md border border-sidebar-border bg-sidebar-accent" transition={{ duration: 0.25, ease: EASE }} />}
                        <m.icon aria-hidden className={cn('relative size-4 shrink-0', m.id === id && 'text-sidebar-primary')} />
                        <span className="relative">{t.app.titles[m.id]}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-sm px-xs pt-sm">
            <div className="text-label text-muted-foreground">{t.app.footer}</div>
            <LanguageSwitch />
          </div>
        </nav>
        {navOpen && drawer && <div aria-hidden className="fixed inset-x-0 top-12 bottom-0 z-20 bg-background/70" onPointerDown={() => setNavOpen(false)} />}
        <main className="relative flex-1 overflow-hidden bg-background" inert={navOpen && drawer}>
          <AnimatePresence mode="wait">
            <motion.div key={id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }}>
              <Suspense
                fallback={
                  <div role="status" className="grid h-full place-items-center text-muted-foreground">
                    {t.app.loading(title)}
                  </div>
                }
              >
                <mod.Component />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  )
}
