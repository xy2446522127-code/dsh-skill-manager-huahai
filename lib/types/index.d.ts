/**
 * @deepseek-ai plugin host-hal types for dsh-skill-manager-huahai.
 */
import type { SkillSummary } from '@deepseek-ai/dsh-skill'

export interface ManagedSourceStatus extends SkillSummary {
  name: string
  ref: string
  url: string
  auto: boolean
  status: 'ok' | 'new' | 'dirty' | 'err' | 'idle'
  local: string | null
  remote: string | null
  ahead: number
  dirty?: boolean
  error?: string
}

export interface LogEntry {
  t: string
  text: string
  cls?: string
}
