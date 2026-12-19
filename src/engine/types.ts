export type Label = 'confirmed' | 'unclear' | 'missing' | 'not_requested'

export type PointSource = 'client_message' | 'client_reply' | 'freelancer_edit'

export type QuestionOrigin = 'rule' | 'suggested' | 'manual'

export type Priority = 'high' | 'medium' | 'low'

export type ClausePolarity = 'request' | 'refusal' | 'doubt' | 'neutral'

export type ProjectTypeId = 'website' | 'logo' | 'app' | 'video' | 'general'

export type ChecklistId =
  | 'purpose'
  | 'pages'
  | 'feature_form'
  | 'feature_contact_details'
  | 'feature_blog'
  | 'feature_shop'
  | 'feature_login'
  | 'feature_gallery'
  | 'content'
  | 'form_fields'
  | 'style'
  | 'deadline'
  | 'client_assets'
  | 'budget'
  | 'definition_of_done'
  | 'audience'
  | 'logo_usage'
  | 'colors'
  | 'file_formats'
  | 'platforms'
  | 'core_flows'
  | 'integrations'
  | 'footage'
  | 'duration'
  | 'aspect_ratio'
  | 'audio_captions'
  | 'deliverables'

export type ChecklistGroup = 'core' | 'feature' | 'logistics'

export interface Evidence {
  quote: string
  start: number
  end: number
}

export interface Point {
  id: string
  checklistId: ChecklistId
  label: Label
  text: string
  evidence: Evidence[]
  source: PointSource
}

export interface Question {
  id: string
  checklistIds: ChecklistId[]
  text: string
  priority: Priority
  answer?: string
  origin: QuestionOrigin
}

export interface BriefField {
  key: ChecklistId | 'features' | 'not_included'
  label: string
  value: string
  status: Label
}

export interface ChecklistItem {
  id: string
  checklistId?: ChecklistId
  text: string
  done: boolean
  tbc: boolean
  source: 'engine' | 'client_reply' | 'manual'
}

export interface Analysis {
  projectType: ProjectTypeId | null
  points: Point[]
  questions: Question[]
  brief: BriefField[]
}

export interface ChecklistItemDef {
  id: ChecklistId
  group: ChecklistGroup
  label: string
  defaultMissingText: string
  defaultQuestion: string
  priority: Priority
  priorityRank: number
  keywords: readonly string[]
}

export interface ProjectTypeCue {
  phrase: string
  weight: number
  excludeIfPrecededBy?: readonly string[]
}

export interface ProjectTypeDef {
  id: ProjectTypeId
  label: string
  cues: readonly ProjectTypeCue[]
  checklist: readonly ChecklistItemDef[]
}

export interface CueEntry {
  phrase: string
  kind: 'request' | 'refusal' | 'doubt' | 'negated_request'
}

export interface VagueWordEntry {
  term: string
  checklistId: ChecklistId
  question: string
  note: string
}

export interface ShortFormEntry {
  short: string
  expanded: string
  checklistId?: ChecklistId
}

export interface SampleRequest {
  id: string
  title: string
  text: string
}

export interface AnalyzeOptions {
  projectType?: ProjectTypeId
  vagueWords?: readonly VagueWordEntry[]
  checklist?: readonly ChecklistItemDef[]
  shortForms?: Readonly<Record<string, ShortFormEntry>>
}

export interface NormalizedText {
  original: string
  normalized: string
  mapStart: readonly number[]
  mapEnd: readonly number[]
}

export interface Clause {
  id: string
  sentenceIndex: number
  text: string
  normalized: string
  origStart: number
  origEnd: number
  normStart: number
  normEnd: number
  polarity: ClausePolarity
  ownPolarity: ClausePolarity
  signal?: string
  inherited: boolean
  joinerBefore: 'sentence' | 'comma' | 'and' | 'or' | 'reset'
}
