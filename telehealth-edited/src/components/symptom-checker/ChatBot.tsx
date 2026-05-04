'use client'
import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import Link from 'next/link'
import { useLang } from '@/lib/i18n/LangContext'
import { analyzeSymptoms, SymptomResult } from '@/lib/symptom-engine'

interface Message {
  id: string
  role: 'user' | 'bot'
  content: string
  result?: SymptomResult
  timestamp: Date
  type?: 'welcome' | 'analysis' | 'followup' | 'clarification' | 'emergency'
}

const CONFIDENCE_COLORS = [
  { min: 80, bg: 'bg-emerald-500', text: 'text-emerald-700', light: 'bg-emerald-50', border: 'border-emerald-200' },
  { min: 60, bg: 'bg-primary',     text: 'text-primary',     light: 'bg-blue-50',    border: 'border-blue-200'    },
  { min: 0,  bg: 'bg-amber-400',   text: 'text-amber-700',   light: 'bg-amber-50',   border: 'border-amber-200'   },
]

const URGENCY_STYLES = {
  low:       { bg: 'bg-green-50',  text: 'text-green-700',  icon: '✅', border: 'border-green-200' },
  medium:    { bg: 'bg-blue-50',   text: 'text-blue-700',   icon: 'ℹ️', border: 'border-blue-200'  },
  high:      { bg: 'bg-orange-50', text: 'text-orange-700', icon: '⚠️', border: 'border-orange-200' },
  emergency: { bg: 'bg-red-50',    text: 'text-red-700',    icon: '🚨', border: 'border-red-300'   },
}

const QUICK_SYMPTOMS = {
  ar: ['صداع شديد', 'ألم الصدر', 'غثيان ودوار', 'حمى مرتفعة', 'ألم الظهر', 'قلق وتوتر', 'ضيق في التنفس', 'ألم المفاصل'],
  en: ['Severe headache', 'Chest pain', 'Nausea & dizziness', 'High fever', 'Back pain', 'Anxiety', 'Shortness of breath', 'Joint pain'],
}

const FOLLOW_UP_QUESTIONS = {
  ar: [
    'منذ متى وأنت تعاني من هذه الأعراض؟',
    'هل الأعراض مستمرة أم تأتي وتذهب؟',
    'هل لديك أي أمراض مزمنة أو تتناول أدوية حالياً؟',
    'هل سبق وشُخِّصت بحالة مشابهة؟',
    'هل الألم يشتد عند ممارسة النشاط البدني؟',
  ],
  en: [
    'How long have you been experiencing these symptoms?',
    'Are the symptoms constant or do they come and go?',
    'Do you have any chronic conditions or are you currently on medication?',
    'Have you been diagnosed with a similar condition before?',
    'Does the pain worsen with physical activity?',
  ],
}

function getConfidenceColor(confidence: number) {
  return CONFIDENCE_COLORS.find(c => confidence >= c.min) ?? CONFIDENCE_COLORS[2]
}

function makeWelcomeText(lang: 'ar' | 'en') {
  return lang === 'ar'
    ? 'مرحباً 👋\n\nأنا مساعدك الطبي الذكي المدعوم بالذكاء الاصطناعي.\n\nصف لي أعراضك بالتفصيل وسأساعدك في:\n• تحديد التخصص الطبي المناسب لحالتك\n• تقييم درجة الإلحاح وما إذا كنت تحتاج رعاية فورية\n• توجيهك لحجز موعد مع الطبيب المناسب\n\nيمكنك البدء بكتابة أعراضك أو اختيار أحدها من الاقتراحات أدناه.'
    : 'Hello 👋\n\nI\'m your AI-powered medical assistant.\n\nDescribe your symptoms in detail and I\'ll help you:\n• Identify the right medical specialty for your condition\n• Assess urgency and whether you need immediate care\n• Guide you to book an appointment with the right doctor\n\nStart typing your symptoms or choose from the quick suggestions below.'
}

export default function ChatBot() {
  const { lang, isRTL } = useLang()

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'bot',
      content: makeWelcomeText(lang),
      timestamp: new Date(),
      type: 'welcome',
    }
  ])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [conversationCount, setConversationCount] = useState(0)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    setMessages(prev => {
      const updated = [...prev]
      if (updated[0]?.id === 'welcome') {
        updated[0] = { ...updated[0], content: makeWelcomeText(lang) }
      }
      return updated
    })
  }, [lang])

  const processMessage = (text: string) => {
    if (!text.trim() || isTyping) return

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsTyping(true)
    setConversationCount(c => c + 1)

    const thinkTime = 1100 + Math.random() * 600

    setTimeout(() => {
      const result = analyzeSymptoms(text)
      const isEmergency = result.urgencyLevel === 'emergency'

      const botContent = isEmergency
        ? (lang === 'ar'
            ? '🚨 تنبيه طارئ! هذه الأعراض تستدعي الإسعاف الفوري.'
            : '🚨 Emergency Alert! These symptoms require immediate medical attention.')
        : (lang === 'ar'
            ? 'بناءً على ما وصفته، إليك تقييم أعراضك:'
            : 'Based on what you described, here\'s your symptom assessment:')

      const botMsg: Message = {
        id: `b-${Date.now()}`,
        role: 'bot',
        content: botContent,
        result,
        timestamp: new Date(),
        type: isEmergency ? 'emergency' : 'analysis',
      }
      setMessages(prev => [...prev, botMsg])

      // Smart follow-up: always ask a follow-up unless emergency or too many turns
      if (!isEmergency && conversationCount < 3) {
        const followUpText = result.followUpQuestion
          ? result.followUpQuestion[lang]
          : FOLLOW_UP_QUESTIONS[lang][Math.min(conversationCount, FOLLOW_UP_QUESTIONS[lang].length - 1)]

        setTimeout(() => {
          const followUpMsg: Message = {
            id: `fq-${Date.now()}`,
            role: 'bot',
            content: followUpText,
            timestamp: new Date(),
            type: 'followup',
          }
          setMessages(prev => [...prev, followUpMsg])
          setIsTyping(false)
        }, 700)
      } else {
        setIsTyping(false)
      }
    }, thinkTime)
  }

  const handleSend = () => processMessage(input.trim())

  const handleQuickSymptom = (symptom: string) => processMessage(symptom)

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleReset = () => {
    setMessages([{
      id: 'welcome',
      role: 'bot',
      content: makeWelcomeText(lang),
      timestamp: new Date(),
      type: 'welcome',
    }])
    setConversationCount(0)
    setInput('')
  }

  const formatTime = (d: Date) =>
    d.toLocaleTimeString(lang === 'ar' ? 'ar-JO' : 'en-JO', { hour: '2-digit', minute: '2-digit' })

  const t = {
    header:      lang === 'ar' ? 'المساعد الطبي الذكي'   : 'AI Medical Assistant',
    online:      lang === 'ar' ? 'متاح الآن'              : 'Online now',
    guidance:    lang === 'ar' ? 'للإرشاد فقط'           : 'Guidance only',
    placeholder: lang === 'ar' ? 'اصف أعراضك بالتفصيل... (مثال: لدي صداع شديد في جهة واحدة مع غثيان منذ يومين)' : 'Describe your symptoms in detail... (e.g. severe one-sided headache with nausea for 2 days)',
    send:        lang === 'ar' ? 'إرسال'                  : 'Send',
    hint:        lang === 'ar' ? 'Enter للإرسال · Shift+Enter لسطر جديد' : 'Enter to send · Shift+Enter for new line',
    quickTitle:  lang === 'ar' ? 'اقتراحات سريعة:'       : 'Quick symptoms:',
    newChat:     lang === 'ar' ? 'محادثة جديدة'          : 'New Chat',
    bookBtn:     (spec: string) => lang === 'ar' ? `← احجز مع طبيب ${spec}` : `Book with ${spec} Doctor →`,
    urgencyLbl:  lang === 'ar' ? 'مستوى الإلحاح:' : 'Urgency level:',
    topSpec:     lang === 'ar' ? 'التخصص الموصى به:' : 'Recommended Specialty:',
    condLbl:     lang === 'ar' ? 'بناءً على أعراضك:' : 'Based on your symptoms:',
    specLbl:     lang === 'ar' ? 'التخصص:' : 'Specialty:',
    disclaimer:  lang === 'ar' ? '⚠️ هذا المساعد للإرشاد فقط ولا يُغني عن الاستشارة الطبية.' : '⚠️ This assistant is for guidance only and does not replace professional medical advice.',
  }

  return (
    <div className="flex flex-col h-[680px] bg-white rounded-2xl shadow-sm border border-border overflow-hidden">

      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-primary to-primary-dark text-white shrink-0">
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/>
            <circle cx="12" cy="13" r="2"/>
          </svg>
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm">{t.header}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-blue-100">{t.online}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-xs text-blue-100 bg-white/10 rounded-lg px-2.5 py-1">{t.guidance}</div>
          <button
            onClick={handleReset}
            className="text-xs text-blue-100 bg-white/10 hover:bg-white/20 rounded-lg px-2.5 py-1 transition"
            title={t.newChat}
          >
            🔄
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4" dir={isRTL ? 'rtl' : 'ltr'}>
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>

            {/* Avatar */}
            <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center
              ${msg.role === 'bot'
                ? msg.type === 'emergency' ? 'bg-red-100 text-red-600' : 'bg-primary/10'
                : 'bg-accent/10'
              }`}>
              {msg.role === 'bot'
                ? msg.type === 'emergency'
                  ? <span className="text-sm">🚨</span>
                  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/><circle cx="12" cy="13" r="2"/></svg>
                : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              }
            </div>

            {/* Bubble */}
            <div className={`max-w-[85%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line
                ${msg.role === 'user'
                  ? 'bg-primary text-white rounded-tr-sm'
                  : msg.type === 'emergency'
                    ? 'bg-red-50 text-red-800 border border-red-200 rounded-tl-sm'
                    : msg.type === 'followup'
                      ? 'bg-blue-50 text-blue-800 border border-blue-200 rounded-tl-sm'
                      : 'bg-surface text-body border border-border/60 rounded-tl-sm'
                }`}>
                <p>{msg.content}</p>

                {/* Analysis Result Card */}
                {msg.result && (
                  <div className="mt-3 space-y-2">

                    {/* Urgency Badge */}
                    {(() => {
                      const us = URGENCY_STYLES[msg.result.urgencyLevel]
                      return (
                        <div className={`flex items-start gap-2 p-2.5 rounded-xl ${us.bg} border ${us.border}`}>
                          <span className="text-base shrink-0">{us.icon}</span>
                          <div>
                            <span className={`text-xs font-bold ${us.text}`}>{t.urgencyLbl} </span>
                            <span className={`text-xs ${us.text}`}>{msg.result.urgencyMessage[lang]}</span>
                          </div>
                        </div>
                      )
                    })()}

                    {/* Conditions */}
                    <p className="text-xs font-semibold text-muted mt-1">{t.condLbl}</p>
                    {msg.result.conditions.map((cond, i) => {
                      const col = getConfidenceColor(cond.confidence)
                      return (
                        <div key={i} className={`rounded-xl p-3 ${col.light} border ${col.border}`}>
                          <div className="flex items-center justify-between mb-1.5 gap-2">
                            <span className={`font-semibold text-xs ${col.text}`}>{cond.name[lang]}</span>
                            <span className={`text-xs font-bold ${col.text}`}>{cond.confidence}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${col.bg}`}
                              style={{ width: `${cond.confidence}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-xs text-muted">
                            {t.specLbl} <span className="font-medium text-body">{cond.specialty[lang]}</span>
                          </p>
                        </div>
                      )
                    })}

                    {/* CTA */}
                    {msg.result.urgencyLevel !== 'emergency' && (
                      <div className="pt-2 border-t border-border/60">
                        <p className="text-xs text-muted mb-2">
                          {t.topSpec} <span className="font-bold text-primary">{msg.result.topSpecialty[lang]}</span>
                        </p>
                        <Link
                          href={`/book?specialty=${msg.result.topSpecialtyKey}`}
                          className="inline-flex items-center gap-1.5 bg-primary text-white text-xs font-semibold px-3 py-2 rounded-lg btn-depth-primary w-full justify-center"
                        >
                          {t.bookBtn(msg.result.topSpecialty[lang])}
                        </Link>
                      </div>
                    )}

                    {/* Emergency CTA */}
                    {msg.result.urgencyLevel === 'emergency' && (
                      <div className="pt-2 border-t border-red-200">
                        <a
                          href="tel:911"
                          className="inline-flex items-center gap-2 bg-red-600 text-white text-xs font-bold px-3 py-2 rounded-lg w-full justify-center animate-pulse"
                        >
                          🚨 {lang === 'ar' ? 'اتصل بالإسعاف: 911' : 'Call Emergency: 911'}
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick symptoms (welcome only) */}
              {msg.type === 'welcome' && (
                <div className="mt-2" dir={isRTL ? 'rtl' : 'ltr'}>
                  <p className="text-xs text-muted mb-2">{t.quickTitle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SYMPTOMS[lang].map(s => (
                      <button
                        key={s}
                        onClick={() => handleQuickSymptom(s)}
                        className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-lg hover:bg-primary hover:text-white transition font-medium"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <span className="text-xs text-muted px-1">{formatTime(msg.timestamp)}</span>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex gap-3" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/><circle cx="12" cy="13" r="2"/></svg>
            </div>
            <div className="bg-surface border border-border/60 rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1.5 items-center h-4">
                {[0, 1, 2].map(i => (
                  <span
                    key={i}
                    className="w-2 h-2 rounded-full bg-primary"
                    style={{ animation: 'typing 1.2s ease-in-out infinite', animationDelay: `${i * 0.2}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Disclaimer */}
      <div className="px-4 py-1.5 bg-amber-50 border-t border-amber-100">
        <p className="text-[11px] text-amber-700 text-center">{t.disclaimer}</p>
      </div>

      {/* Input area */}
      <div className="px-4 py-3 border-t border-border bg-white shrink-0" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isTyping}
            rows={1}
            placeholder={t.placeholder}
            className="flex-1 resize-none rounded-xl border border-border px-4 py-2.5 text-sm text-body placeholder-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition disabled:opacity-50 disabled:bg-surface max-h-32"
            style={{ direction: isRTL ? 'rtl' : 'ltr' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="shrink-0 w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center btn-depth-primary disabled:opacity-40 disabled:cursor-not-allowed transition"
            aria-label={t.send}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: isRTL ? 'scaleX(-1)' : undefined }}>
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-muted mt-2 text-center">{t.hint}</p>
      </div>
    </div>
  )
}
