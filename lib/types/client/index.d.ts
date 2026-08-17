/**
 * Browser-hal view props for dsh-skill-manager-huahai.
 */
import type { ReactNode } from 'react'

export interface SkillManagerProps {
  useSessions: (selector: (state: any) => string) => string
}
