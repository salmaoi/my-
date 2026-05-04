'use client'
import { useState, useEffect } from 'react'
import { useLang } from '@/lib/i18n/LangContext'

type FontSize = 'sm' | 'md' | 'lg' | 'xl'
type ContrastMode = 'normal' | 'high' | 'dark'

const FONT_SIZES: Record<FontSize, { scale: number; label: { ar: string; en: string } }> = {
  sm: { scale: 0.9,  label: { ar: 'صغير',   en: 'Small'   } },
  md: { scale: 1.0,  label: { ar: 'عادي',   en: 'Normal'  } },
  lg: { scale: 1.15, label: { ar: 'كبير',   en: 'Large'   } },
  xl: { scale: 1.3,  label: { ar: 'أكبر',  en: 'X-Large' } },
}

const CONTRAST_MODES: Record<ContrastMode, { label: { ar: string; en: string }; icon: string }> = {
  normal: { label: { ar: 'عادي',         en: 'Normal'      }, icon: '🌤' },
  high:   { label: { ar: 'تباين عالٍ',  en: 'High Contrast' }, icon: '◐'  },
  dark:   { label: { ar: 'داكن',         en: 'Dark'         }, icon: '🌙' },
}

function applyContrast(mode: ContrastMode) {
  const root = document.documentElement
  root.classList.remove('contrast-high', 'contrast-dark')
  if (mode === 'high') root.classList.add('contrast-high')
  if (mode === 'dark') root.classList.add('contrast-dark')
}

function applyFontSize(size: FontSize) {
  const root = document.documentElement
  root.style.fontSize = `${FONT_SIZES[size].scale * 16}px`
}

export default function AccessibilityWidget() {
  const { lang, isRTL } = useLang()
  const [open, setOpen]         = useState(false)
  const [fontSize, setFontSize] = useState<FontSize>('md')
  const [contrast, setContrast] = useState<ContrastMode>('normal')

  // Persist preferences
  useEffect(() => {
    const savedSize    = (localStorage.getItem('a11y-font')     as FontSize)    || 'md'
    const savedContrast = (localStorage.getItem('a11y-contrast') as ContrastMode) || 'normal'
    setFontSize(savedSize)
    setContrast(savedContrast)
    applyFontSize(savedSize)
    applyContrast(savedContrast)
  }, [])

  const changeFontSize = (size: FontSize) => {
    setFontSize(size)
    applyFontSize(size)
    localStorage.setItem('a11y-font', size)
  }

  const changeContrast = (mode: ContrastMode) => {
    setContrast(mode)
    applyContrast(mode)
    localStorage.setItem('a11y-contrast', mode)
  }

  const t = {
    title:      lang === 'ar' ? 'إمكانية الوصول' : 'Accessibility',
    fontSize:   lang === 'ar' ? 'حجم الخط'       : 'Font Size',
    contrast:   lang === 'ar' ? 'وضع التباين'    : 'Contrast Mode',
    reset:      lang === 'ar' ? 'إعادة ضبط'      : 'Reset',
    close:      lang === 'ar' ? 'إغلاق'           : 'Close',
    decrease:   lang === 'ar' ? 'تصغير الخط'     : 'Decrease font',
    increase:   lang === 'ar' ? 'تكبير الخط'     : 'Increase font',
  }

  const sizes: FontSize[] = ['sm', 'md', 'lg', 'xl']

  const handleReset = () => {
    changeFontSize('md')
    changeContrast('normal')
  }

  return (
    <>
      {/* Inject contrast CSS variables */}
      <style>{`
        .contrast-high {
          filter: contrast(1.4) saturate(0.5);
        }
        .contrast-dark {
          filter: invert(1) hue-rotate(180deg);
        }
        .contrast-dark img,
        .contrast-dark video,
        .contrast-dark iframe {
          filter: invert(1) hue-rotate(180deg);
        }
      `}</style>

      {/* Floating trigger button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="fixed z-50 bottom-6 left-6 w-12 h-12 rounded-full bg-primary text-white shadow-lg flex items-center justify-center text-xl hover:bg-primary-dark transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary/50"
        aria-label={t.title}
        title={t.title}
      >
        ♿
      </button>

      {/* Panel */}
      {open && (
        <div
          className="fixed z-50 bottom-20 left-6 w-72 bg-white rounded-2xl shadow-2xl border border-border p-5 animate-in fade-in slide-in-from-bottom-3 duration-200"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">♿</span>
              <h3 className="font-bold text-body text-sm">{t.title}</h3>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-muted hover:text-body transition-colors text-lg leading-none"
              aria-label={t.close}
            >
              ×
            </button>
          </div>

          {/* Font Size section */}
          <div className="mb-4">
            <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">
              {t.fontSize}
            </p>
            {/* Quick +/- controls */}
            <div className="flex items-center gap-2 mb-2">
              <button
                onClick={() => {
                  const idx = sizes.indexOf(fontSize)
                  if (idx > 0) changeFontSize(sizes[idx - 1])
                }}
                disabled={fontSize === 'sm'}
                className="flex-1 py-1.5 rounded-lg border border-border text-sm font-bold hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed transition"
                aria-label={t.decrease}
              >
                A−
              </button>
              <span className="text-xs text-muted font-medium w-16 text-center">
                {FONT_SIZES[fontSize].label[lang]}
              </span>
              <button
                onClick={() => {
                  const idx = sizes.indexOf(fontSize)
                  if (idx < sizes.length - 1) changeFontSize(sizes[idx + 1])
                }}
                disabled={fontSize === 'xl'}
                className="flex-1 py-1.5 rounded-lg border border-border text-sm font-bold hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed transition"
                aria-label={t.increase}
              >
                A+
              </button>
            </div>
            {/* Size dots */}
            <div className="flex gap-2">
              {sizes.map(s => (
                <button
                  key={s}
                  onClick={() => changeFontSize(s)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    fontSize === s
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'border-border hover:bg-surface text-muted'
                  }`}
                >
                  {FONT_SIZES[s].label[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Contrast section */}
          <div className="mb-4">
            <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">
              {t.contrast}
            </p>
            <div className="flex gap-2">
              {(Object.keys(CONTRAST_MODES) as ContrastMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => changeContrast(mode)}
                  className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl border text-xs font-semibold transition ${
                    contrast === mode
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'border-border hover:bg-surface text-muted'
                  }`}
                >
                  <span className="text-base">{CONTRAST_MODES[mode].icon}</span>
                  <span className="leading-tight">{CONTRAST_MODES[mode].label[lang]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Reset */}
          <button
            onClick={handleReset}
            className="w-full py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-muted hover:text-body hover:bg-gray-100 transition"
          >
            ↺ {t.reset}
          </button>
        </div>
      )}
    </>
  )
}
