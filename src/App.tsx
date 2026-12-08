import { Suspense, useEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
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

/** Desktop only: the nav collapses to an icon rail. Saved so it survives a reload. */
const RAIL_KEY = 'vsl-nav-collapsed'
const readCollapsed = () => {
  try {
    return localStorage.getItem(RAIL_KEY) === '1'
  } catch {
    return false
  }
}
/** `[` toggles the rail, except while typing. Cmd+[ is browser Back, so it is left alone; AltGr/Option layouts still work. */
const isRailKey = (e: KeyboardEvent) => {
  if (e.key !== '[' || e.metaKey || (e.ctrlKey && !e.altKey) || e.defaultPrevented) return false
  const el = e.target
  return !(el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))
}

/** EN | DE switch. The visible code is hidden from screen readers, which hear the language's own name instead. */
function LanguageSwitch({ vertical }: { vertical: boolean }) {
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
  return <Segmented label={t.app.language} vertical={vertical} value={locale} onChange={setLocale} options={[option('en', 'EN', 'English'), option('de', 'DE', 'Deutsch')]} />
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
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const rail = collapsed && isDesktop // below md the drawer is unchanged
  useEffect(() => {
    try {
      localStorage.setItem(RAIL_KEY, collapsed ? '1' : '0')
    } catch {
      // storage blocked: the state lasts for this page only
    }
  }, [collapsed])
  useEffect(() => {
    if (!isDesktop) return
    const onKey = (e: KeyboardEvent) => {
      if (!isRailKey(e)) return
      e.preventDefault()
      setCollapsed((c) => !c)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [isDesktop])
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
      {/* md+: a two-column grid whose first track animates between 15rem (= the old w-60) and the 3.5rem rail. */}
      <div
        className={cn(
          'flex h-full max-md:flex-col md:grid md:grid-rows-1 md:transition-[grid-template-columns] md:duration-200 md:ease-out-quart motion-reduce:transition-none',
          rail ? 'md:grid-cols-[3.5rem_minmax(0,1fr)]' : 'md:grid-cols-[15rem_minmax(0,1fr)]',
        )}
      >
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
            'flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:w-auto md:min-w-0 md:overflow-hidden',
            'max-md:fixed max-md:top-12 max-md:bottom-0 max-md:left-0 max-md:z-30 max-md:overscroll-contain max-md:transition-[translate] max-md:duration-200 max-md:ease-out-quart',
            // visibility flips instantly on open (so focus can move in) and only after the slide-out on close
            !navOpen && 'max-md:invisible max-md:-translate-x-full max-md:transition-[translate,visibility]',
          )}
        >
          {/* Fixed-width content: the nav clips it while the track animates, so nothing reflows mid-transition. −1px for the nav's right border. */}
          <div className={cn('flex min-h-0 w-full flex-1 flex-col px-sm py-md md:shrink-0', rail ? 'md:w-[calc(3.5rem-1px)]' : 'md:w-[calc(15rem-1px)]')}>
            <div className={cn('relative mb-lg flex flex-col max-md:hidden', !rail && 'px-xs')}>
              {!rail && (
                <>
                  <Wordmark />
                  <div className="text-label text-muted-foreground">{t.app.tagline}</div>
                </>
              )}
              <Button
                size="icon"
                variant="ghost"
                aria-label={t.app.sidebar}
                aria-expanded={!collapsed}
                aria-controls={NAV_ID}
                title={collapsed ? t.app.expand : t.app.collapse}
                onClick={() => setCollapsed(!collapsed)}
                className={cn(!rail && 'absolute -top-1 right-0')}
              >
                {collapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
              </Button>
            </div>
            <div className="flex flex-1 flex-col gap-md overflow-y-auto">
              {GROUPS.map((g, gi) => (
                <div key={g} className="flex flex-col">
                  {/* In the rail the heading stays as the list's accessible name; a hairline replaces it visually. */}
                  {rail && gi > 0 && <div aria-hidden className="mb-md border-t border-sidebar-border" />}
                  <div id={groupId(g)} className={rail ? 'sr-only' : 'type-eyebrow px-xs pb-xs'}>
                    {t.app.groups[g]}
                  </div>
                  <ul aria-labelledby={groupId(g)} className="flex flex-col">
                    {MODULES.filter((m) => m.group === g).map((m) => (
                      <li key={m.id}>
                        <a
                          href={`#${m.id}`}
                          aria-current={m.id === id ? 'page' : undefined}
                          aria-label={rail ? t.app.titles[m.id] : undefined}
                          title={rail ? t.app.titles[m.id] : undefined}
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
                          <span className={rail ? 'sr-only' : 'relative'}>{t.app.titles[m.id]}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className={cn('flex flex-col gap-sm pt-sm', !rail && 'px-xs')}>
              <div className={cn('text-label text-muted-foreground', rail && 'hidden')}>
                {t.app.footer}
                <span className="max-md:hidden">{t.app.footerShortcut}</span>
              </div>
              <LanguageSwitch vertical={rail} />
            </div>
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
