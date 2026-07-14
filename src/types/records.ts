export interface Tag {
  id: string
  name: string
  createdAt: string
}

export interface RecordTag {
  recordId: string
  tagId: string
  createdAt: string
}

export interface DayRecord {
  id: string
  recordDate: string
  relationshipDay: number
  title: string
  content: string
  weather: string | null
  location: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface DayRecordSummary extends DayRecord {
  tags: Tag[]
  imageCount: number
  videoCount: number
}

export type DayRecordDetail = DayRecordSummary

export interface DayRecordFormInput {
  recordDate: string
  title: string
  content: string
  weather: string
  location: string
  tagIds: string[]
  newTagNames: string[]
}

export type DayRecordCreatePayload = DayRecordFormInput

export interface DayRecordUpdatePayload extends DayRecordFormInput {
  id: string
  originalUpdatedAt: string
}

export interface AdjacentRecord {
  id: string
  recordDate: string
  relationshipDay: number
  title: string
}

export interface AdjacentRecords {
  previous: AdjacentRecord | null
  next: AdjacentRecord | null
}

export interface CalendarCell {
  date: string
  dayNumber: number
  isCurrentMonth: boolean
  isToday: boolean
  isRelationshipStart: boolean
  isDay52: boolean
}

export interface CalendarMonthRange {
  year: number
  month: number
  monthKey: string
  monthStart: string
  monthEnd: string
  gridStart: string
  gridEnd: string
}

export interface ServiceResult<T> {
  data: T | null
  error: Error | null
}
