// Lightweight i18n helper for the Reasoning Live Orca plugin.
// Supported locales: en, zh-CN, es, ja, ko, pt-BR, de, fr, ru.

export const SUPPORTED_LOCALES = ['en', 'zh-CN', 'es', 'ja', 'ko', 'pt-BR', 'de', 'fr', 'ru']

export const MESSAGES = {
  en: {
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    usagePct: 'Usage {pct}%',
    contextPct: 'Context {pct}%',
    usageLimitUntil: 'Usage limit until {when}',
    limitAt: 'Limit {when}',
    noUsageData: 'No usage data',
    noUsageDataYet: 'No usage data yet',
    emptyDefault: 'No reasoning yet.',
    emptyWaitingRuntime: 'Waiting for Orca runtime...',
    emptyTerminal: 'No reasoning in this terminal.',
    emptyNotAgentTab: 'This tab is not an agent chat.',
    emptyNoActiveChat: 'No active chat.',
    emptyContextCleared: 'Context cleared. No reasoning yet.',
    chooseChat: 'No active chat — choose...',
    terminalPrefix: 'Terminal · {label}',
    claudeTerminal: 'Claude (terminal)',
    thinking: 'thinking...',
    contextCompacted: 'Context compacted',
    contextCompactedRange: 'Context compacted ({before}k → {after}k)',
    contextCompactedAfter: 'Context compacted ({after}k)',
    refreshError: 'Unable to refresh panel. Retrying...',
    statusUsageTooltip: 'Weekly usage pace and context for the active agent chat',
  },
  'zh-CN': {
    days: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    usagePct: '用量 {pct}%',
    contextPct: '上下文 {pct}%',
    usageLimitUntil: '用量已达上限，恢复时间：{when}',
    limitAt: '预计上限 {when}',
    noUsageData: '暂无用量数据',
    noUsageDataYet: '暂无用量数据',
    emptyDefault: '暂无推理内容。',
    emptyWaitingRuntime: '正在等待 Orca 运行时...',
    emptyTerminal: '此终端暂无推理内容。',
    emptyNotAgentTab: '此标签页不是代理对话。',
    emptyNoActiveChat: '没有活动对话。',
    emptyContextCleared: '上下文已清空。暂无推理内容。',
    chooseChat: '无活动对话 — 请选择...',
    terminalPrefix: '终端 · {label}',
    claudeTerminal: 'Claude（终端）',
    thinking: '思考中...',
    contextCompacted: '上下文已压缩',
    contextCompactedRange: '上下文已压缩（{before}k → {after}k）',
    contextCompactedAfter: '上下文已压缩（{after}k）',
    refreshError: '无法刷新面板，正在重试...',
    statusUsageTooltip: '当前代理对话的每周用量节奏和上下文',
  },
  es: {
    days: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    usagePct: 'Uso {pct}%',
    contextPct: 'Contexto {pct}%',
    usageLimitUntil: 'Límite de uso hasta {when}',
    limitAt: 'Límite {when}',
    noUsageData: 'Sin datos de uso',
    noUsageDataYet: 'Aún sin datos de uso',
    emptyDefault: 'Aún no hay razonamiento.',
    emptyWaitingRuntime: 'Esperando al entorno de Orca...',
    emptyTerminal: 'No hay razonamiento en esta terminal.',
    emptyNotAgentTab: 'Esta pestaña no es un chat de agente.',
    emptyNoActiveChat: 'No hay chat activo.',
    emptyContextCleared: 'Contexto limpiado. Aún no hay razonamiento.',
    chooseChat: 'Sin chat activo — elige...',
    terminalPrefix: 'Terminal · {label}',
    claudeTerminal: 'Claude (terminal)',
    thinking: 'pensando...',
    contextCompacted: 'Contexto compactado',
    contextCompactedRange: 'Contexto compactado ({before}k → {after}k)',
    contextCompactedAfter: 'Contexto compactado ({after}k)',
    refreshError: 'No se puede actualizar el panel. Reintentando...',
    statusUsageTooltip: 'Ritmo semanal de uso y contexto del chat activo',
  },
  ja: {
    days: ['日', '月', '火', '水', '木', '金', '土'],
    usagePct: '使用量 {pct}%',
    contextPct: 'コンテキスト {pct}%',
    usageLimitUntil: '使用制限中（{when} まで）',
    limitAt: '上限見込み {when}',
    noUsageData: '使用量データなし',
    noUsageDataYet: '使用量データはまだありません',
    emptyDefault: '推論はまだありません。',
    emptyWaitingRuntime: 'Orca ランタイムを待機中...',
    emptyTerminal: 'このターミナルに推論はありません。',
    emptyNotAgentTab: 'このタブはエージェントチャットではありません。',
    emptyNoActiveChat: 'アクティブなチャットがありません。',
    emptyContextCleared: 'コンテキストをクリアしました。推論はまだありません。',
    chooseChat: 'アクティブなチャットなし — 選択...',
    terminalPrefix: 'ターミナル · {label}',
    claudeTerminal: 'Claude（ターミナル）',
    thinking: '思考中...',
    contextCompacted: 'コンテキストを圧縮しました',
    contextCompactedRange: 'コンテキストを圧縮しました（{before}k → {after}k）',
    contextCompactedAfter: 'コンテキストを圧縮しました（{after}k）',
    refreshError: 'パネルを更新できません。再試行中...',
    statusUsageTooltip: 'アクティブなエージェントチャットの週間使用ペースとコンテキスト',
  },
  ko: {
    days: ['일', '월', '화', '수', '목', '금', '토'],
    usagePct: '사용량 {pct}%',
    contextPct: '컨텍스트 {pct}%',
    usageLimitUntil: '사용량 제한 ({when}까지)',
    limitAt: '한도 예상 {when}',
    noUsageData: '사용량 데이터 없음',
    noUsageDataYet: '아직 사용량 데이터 없음',
    emptyDefault: '아직 추론 내용이 없습니다.',
    emptyWaitingRuntime: 'Orca 런타임 대기 중...',
    emptyTerminal: '이 터미널에 추론 내용이 없습니다.',
    emptyNotAgentTab: '이 탭은 에이전트 채팅이 아닙니다.',
    emptyNoActiveChat: '활성 채팅이 없습니다.',
    emptyContextCleared: '컨텍스트가 지워졌습니다. 아직 추론 내용이 없습니다.',
    chooseChat: '활성 채팅 없음 — 선택...',
    terminalPrefix: '터미널 · {label}',
    claudeTerminal: 'Claude (터미널)',
    thinking: '생각 중...',
    contextCompacted: '컨텍스트 압축됨',
    contextCompactedRange: '컨텍스트 압축됨 ({before}k → {after}k)',
    contextCompactedAfter: '컨텍스트 압축됨 ({after}k)',
    refreshError: '패널을 새로 고칠 수 없습니다. 다시 시도 중...',
    statusUsageTooltip: '활성 에이전트 채팅의 주간 사용량 추세 및 컨텍스트',
  },
  'pt-BR': {
    days: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    usagePct: 'Uso {pct}%',
    contextPct: 'Contexto {pct}%',
    usageLimitUntil: 'Limite de uso até {when}',
    limitAt: 'Limite {when}',
    noUsageData: 'Sem dados de uso',
    noUsageDataYet: 'Ainda sem dados de uso',
    emptyDefault: 'Nenhum raciocínio ainda.',
    emptyWaitingRuntime: 'Aguardando o runtime do Orca...',
    emptyTerminal: 'Nenhum raciocínio neste terminal.',
    emptyNotAgentTab: 'Esta aba não é um chat de agente.',
    emptyNoActiveChat: 'Nenhum chat ativo.',
    emptyContextCleared: 'Contexto limpo. Nenhum raciocínio ainda.',
    chooseChat: 'Nenhum chat ativo — escolher...',
    terminalPrefix: 'Terminal · {label}',
    claudeTerminal: 'Claude (terminal)',
    thinking: 'pensando...',
    contextCompacted: 'Contexto compactado',
    contextCompactedRange: 'Contexto compactado ({before}k → {after}k)',
    contextCompactedAfter: 'Contexto compactado ({after}k)',
    refreshError: 'Não foi possível atualizar o painel. Tentando novamente...',
    statusUsageTooltip: 'Ritmo semanal de uso e contexto do chat de agente ativo',
  },
  de: {
    days: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
    usagePct: 'Nutzung {pct}%',
    contextPct: 'Kontext {pct}%',
    usageLimitUntil: 'Nutzungslimit bis {when}',
    limitAt: 'Limit {when}',
    noUsageData: 'Keine Nutzungsdaten',
    noUsageDataYet: 'Noch keine Nutzungsdaten',
    emptyDefault: 'Noch keine Gedanken.',
    emptyWaitingRuntime: 'Warte auf Orca-Runtime...',
    emptyTerminal: 'Keine Gedanken in diesem Terminal.',
    emptyNotAgentTab: 'Dieser Tab ist kein Agenten-Chat.',
    emptyNoActiveChat: 'Kein aktiver Chat.',
    emptyContextCleared: 'Kontext geleert. Noch keine Gedanken.',
    chooseChat: 'Kein aktiver Chat — auswählen...',
    terminalPrefix: 'Terminal · {label}',
    claudeTerminal: 'Claude (Terminal)',
    thinking: 'denkt nach...',
    contextCompacted: 'Kontext komprimiert',
    contextCompactedRange: 'Kontext komprimiert ({before}k → {after}k)',
    contextCompactedAfter: 'Kontext komprimiert ({after}k)',
    refreshError: 'Panel kann nicht aktualisiert werden. Erneuter Versuch...',
    statusUsageTooltip: 'Wöchentliches Nutzungstempo und Kontext des aktiven Agenten-Chats',
  },
  fr: {
    days: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
    usagePct: 'Utilisation {pct}%',
    contextPct: 'Contexte {pct}%',
    usageLimitUntil: 'Limite atteinte jusqu’à {when}',
    limitAt: 'Limite {when}',
    noUsageData: 'Aucune donnée d’utilisation',
    noUsageDataYet: 'Pas encore de données d’utilisation',
    emptyDefault: 'Aucun raisonnement pour le moment.',
    emptyWaitingRuntime: 'En attente du runtime Orca...',
    emptyTerminal: 'Aucun raisonnement dans ce terminal.',
    emptyNotAgentTab: 'Cet onglet n’est pas un chat d’agent.',
    emptyNoActiveChat: 'Aucun chat actif.',
    emptyContextCleared: 'Contexte effacé. Aucun raisonnement pour le moment.',
    chooseChat: 'Aucun chat actif — choisir...',
    terminalPrefix: 'Terminal · {label}',
    claudeTerminal: 'Claude (terminal)',
    thinking: 'réflexion...',
    contextCompacted: 'Contexte compacté',
    contextCompactedRange: 'Contexte compacté ({before}k → {after}k)',
    contextCompactedAfter: 'Contexte compacté ({after}k)',
    refreshError: 'Impossible d’actualiser le panneau. Nouvelle tentative...',
    statusUsageTooltip: 'Rythme d’utilisation hebdomadaire et contexte du chat actif',
  },
  ru: {
    days: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
    usagePct: 'Расход {pct}%',
    contextPct: 'Контекст {pct}%',
    usageLimitUntil: 'Лимит до {when}',
    limitAt: 'Лимит {when}',
    noUsageData: 'Нет данных о расходе',
    noUsageDataYet: 'Пока нет данных о расходе',
    emptyDefault: 'Рассуждений пока нет.',
    emptyWaitingRuntime: 'Ожидание среды Orca...',
    emptyTerminal: 'В этом терминале нет рассуждений.',
    emptyNotAgentTab: 'Эта вкладка не является чатом агента.',
    emptyNoActiveChat: 'Нет активного чата.',
    emptyContextCleared: 'Контекст очищен. Рассуждений пока нет.',
    chooseChat: 'Нет активного чата — выбрать...',
    terminalPrefix: 'Терминал · {label}',
    claudeTerminal: 'Claude (терминал)',
    thinking: 'думает...',
    contextCompacted: 'Контекст сжат',
    contextCompactedRange: 'Контекст сжат ({before}k → {after}k)',
    contextCompactedAfter: 'Контекст сжат ({after}k)',
    refreshError: 'Не удалось обновить панель. Повторная попытка...',
    statusUsageTooltip: 'Недельный темп расхода и контекст активного чата агента',
  },
}

const LOWER_MAP = new Map(SUPPORTED_LOCALES.map((loc) => [loc.toLowerCase(), loc]))

export function normalizeLocale(raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.toLowerCase() === 'auto') return null
  const cleaned = trimmed.split('.')[0].split('@')[0].replace(/_/g, '-').toLowerCase()
  if (!cleaned || cleaned === 'c' || cleaned === 'posix') return null
  const exact = LOWER_MAP.get(cleaned)
  if (exact) return exact
  const base = cleaned.split('-')[0]
  if (base === 'zh') return 'zh-CN'
  if (base === 'pt') return 'pt-BR'
  return LOWER_MAP.get(base) ?? null
}

export function detectLocale(setting) {
  const explicit = normalizeLocale(setting)
  if (explicit) return explicit

  const nav = globalThis.navigator
  if (nav) {
    const candidates = Array.isArray(nav.languages) ? nav.languages : []
    for (const candidate of [...candidates, nav.language]) {
      const match = normalizeLocale(candidate)
      if (match) return match
    }
  }

  try {
    const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale
    const match = normalizeLocale(intlLocale)
    if (match) return match
  } catch {
    // Ignore Intl errors in restricted runtimes.
  }

  const env = globalThis.process?.env
  if (env) {
    for (const key of ['LC_ALL', 'LC_MESSAGES', 'LANG']) {
      const match = normalizeLocale(env[key])
      if (match) return match
    }
  }

  return 'en'
}

export function getMessages(locale) {
  return MESSAGES[normalizeLocale(locale) ?? 'en'] ?? MESSAGES.en
}

export function formatMessage(table, key, params) {
  const template = table?.[key] ?? MESSAGES.en[key] ?? key
  if (!params) return template
  return String(template).replace(/\{(\w+)\}/g, (_, name) =>
    params[name] !== undefined && params[name] !== null ? String(params[name]) : '',
  )
}

export function createTranslator(setting) {
  const locale = detectLocale(setting)
  const messages = getMessages(locale)
  return {
    locale,
    messages,
    t(key, params) {
      return formatMessage(messages, key, params)
    },
  }
}
