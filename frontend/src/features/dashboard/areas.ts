import type { ProjectCategory } from '../../api/projects.ts'

/** One fixed colour per area, whatever its count. Checked to stay apart for colour-blind readers. */
export const AREA_COLOURS: Record<ProjectCategory, { stroke: string; dot: string }> = {
  SOFTWARE_ENGINEERING: { stroke: 'stroke-area-1', dot: 'bg-area-1' },
  WEBSITE_BUSINESS: { stroke: 'stroke-area-2', dot: 'bg-area-2' },
  RESTOS: { stroke: 'stroke-area-3', dot: 'bg-area-3' },
  TRADING: { stroke: 'stroke-area-4', dot: 'bg-area-4' },
}
