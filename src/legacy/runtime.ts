import DOMPurify from 'dompurify'
import Swal from 'sweetalert2'
import { restorePreviousBrowserData } from './storage'

const supportedPages = new Set(['index', 'about', 'login', 'signup', 'register', 'notice', 'questions', 'weekly-check', 'reset-password'])
const pageScripts: Record<string, string[]> = {
  index: ['app', 'chatbot'],
  about: ['chatbot'],
  login: ['login', 'chatbot'],
  signup: ['signup', 'chatbot'],
  register: ['register', 'chatbot'],
  notice: ['chatbot'],
  questions: ['questions', 'chatbot'],
  'weekly-check': ['weekly-check'],
  'reset-password': ['reset-password'],
}

export function hasLegacyChat(page: string) {
  return pageScripts[page]?.includes('chatbot') ?? false
}
const actions = new Set([
  'askQuestion', 'closeAIRecommendationModal', 'closeEditProfileModal', 'closeModal', 'closeWeeklyCheckModal',
  'goToNext', 'goToNextQuestion', 'goToQuestions', 'handleKeyPress', 'login', 'logout', 'nextMonth',
  'previousMonth', 'register', 'resetPassword', 'saveProfile', 'sendMessage', 'sendResetEmail', 'showEditProfileModal',
  'showForgotPassword', 'showLoginForm', 'signup', 'startWeeklyCheck', 'switchToLogin', 'switchToRegister',
  'toggleChat', 'toggleMobileMenu', 'togglePassword',
])
const globals = window as unknown as Record<string, unknown>

function callAction(event: Event) {
  if (!(event.target instanceof Element)) return
  const attribute = 'data-legacy-' + event.type
  const control = event.target.closest('[' + attribute + ']')
  const command = control?.getAttribute(attribute)
  if (!control || !command) return

  const link = command.match(/^window\.location\.href=['"]([a-z-]+)\.html['"]$/)
  if (link && supportedPages.has(link[1])) {
    window.location.href = link[1] + '.html'
    return
  }

  const call = command.match(/^([A-Za-z][A-Za-z0-9]*)\((?:(event)|['"]([^'"]*)['"](?:,\s*(this))?)?\)$/)
  if (!call || !actions.has(call[1])) return
  const handler = globals[call[1]]
  if (typeof handler !== 'function') return

  if (control.getAttribute('href') === '#') event.preventDefault()
  if (call[2]) handler(event)
  else if (call[4]) handler(call[3], control)
  else if (call[3] !== undefined) handler(call[3])
  else handler()
}

function loadScript(name: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = import.meta.env.BASE_URL + 'legacy/' + name + '.js'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Unable to load ' + name + '.js'))
    document.body.append(script)
  })
}

function escapeLegacyText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

let initialization: Promise<void> | undefined

async function initialize(page: string) {
  const savedSize = localStorage.getItem('fontSize')
  document.body.classList.add(savedSize === 'normal' ? 'font-normal' : 'font-large')
  restorePreviousBrowserData()
  const ready: Array<() => void> = []
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const [chart, supabase] = await Promise.all([
    page === 'index' ? import('chart.js/auto') : null,
    url && key ? import('@supabase/supabase-js') : null,
  ])

  Object.assign(window, {
    Chart: chart?.default,
    Swal,
    supabaseClient: supabase?.createClient(url, key) ?? null,
    configLoaded: true,
    escapeLegacyText,
    safeLegacyHTML: (markup: string) => DOMPurify.sanitize(markup),
    whenLegacyReady: (handler: () => void) => ready.push(handler),
  })

  document.addEventListener('click', callAction)
  document.addEventListener('keypress', callAction)
  for (const name of pageScripts[page] ?? pageScripts.index) await loadScript(name)
  ready.forEach((handler) => handler())
}

export function startLegacyPage(page: string) {
  return initialization ??= initialize(page)
}

