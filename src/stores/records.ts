import { defineStore } from 'pinia'
import {
  createRecord as createRecordService,
  getRecordById,
  getRecordsByDateRange,
  updateRecord as updateRecordService,
} from '@/services/records/recordService'
import { deleteRecordWithMedia } from '@/services/media/mediaService'
import { getTags } from '@/services/tags/tagService'
import type {
  CalendarMonthRange,
  DayRecordCreatePayload,
  DayRecordDetail,
  DayRecordSummary,
  DayRecordUpdatePayload,
  Tag,
} from '@/types/records'

interface RecordsState {
  recordsById: Record<string, DayRecordSummary>
  recordsByDate: Record<string, string>
  monthCache: Record<string, string[]>
  currentRecord: DayRecordDetail | null
  currentMonthRange: CalendarMonthRange | null
  availableTags: Tag[]
  loading: boolean
  detailLoading: boolean
  saving: boolean
  deleting: boolean
  error: string | null
  requestVersion: number
}

let monthAbortController: AbortController | null = null

const errorMessage = (error: unknown): string => error instanceof Error ? error.message : '请求失败，请稍后重试。'
const cacheKey = (range: CalendarMonthRange): string => `${range.gridStart}:${range.gridEnd}`

export const useRecordsStore = defineStore('records', {
  state: (): RecordsState => ({
    recordsById: {}, recordsByDate: {}, monthCache: {}, currentRecord: null,
    currentMonthRange: null, availableTags: [], loading: false, detailLoading: false,
    saving: false, deleting: false, error: null, requestVersion: 0,
  }),
  getters: {
    currentMonthRecords(state): DayRecordSummary[] {
      if (!state.currentMonthRange) return []
      return (state.monthCache[cacheKey(state.currentMonthRange)] ?? [])
        .map((id) => state.recordsById[id]).filter((record): record is DayRecordSummary => Boolean(record))
    },
  },
  actions: {
    upsertRecord(record: DayRecordSummary): void {
      const previous = this.recordsById[record.id]
      if (previous && previous.recordDate !== record.recordDate) delete this.recordsByDate[previous.recordDate]
      this.recordsById[record.id] = record
      this.recordsByDate[record.recordDate] = record.id
    },
    async fetchMonthRecords(range: CalendarMonthRange, force = false): Promise<void> {
      const key = cacheKey(range)
      this.currentMonthRange = range
      if (!force && this.monthCache[key]) return
      monthAbortController?.abort()
      monthAbortController = new AbortController()
      const version = ++this.requestVersion
      this.loading = true
      this.error = null
      try {
        const records = await getRecordsByDateRange(range.gridStart, range.gridEnd, monthAbortController.signal)
        if (version !== this.requestVersion) return
        const oldIds = this.monthCache[key] ?? []
        for (const id of oldIds) {
          const old = this.recordsById[id]
          if (old) delete this.recordsByDate[old.recordDate]
          delete this.recordsById[id]
        }
        for (const record of records) this.upsertRecord(record)
        this.monthCache[key] = records.map((record) => record.id)
      } catch (error) {
        if (version === this.requestVersion && !(error instanceof DOMException && error.name === 'AbortError')) this.error = errorMessage(error)
      } finally {
        if (version === this.requestVersion) this.loading = false
      }
    },
    async fetchRecordDetail(id: string): Promise<DayRecordDetail | null> {
      this.detailLoading = true
      this.error = null
      try {
        const record = await getRecordById(id)
        this.currentRecord = record
        this.upsertRecord(record)
        return record
      } catch (error) {
        this.currentRecord = null
        this.error = errorMessage(error)
        return null
      } finally {
        this.detailLoading = false
      }
    },
    async fetchTags(): Promise<void> {
      try { this.availableTags = await getTags() } catch (error) { this.error = errorMessage(error) }
    },
    async createRecord(payload: DayRecordCreatePayload): Promise<DayRecordDetail | null> {
      if (this.saving) return null
      this.saving = true
      this.error = null
      try {
        const record = await createRecordService(payload)
        this.upsertRecord(record)
        this.currentRecord = record
        this.monthCache = {}
        return record
      } catch (error) { this.error = errorMessage(error); return null } finally { this.saving = false }
    },
    async updateRecord(payload: DayRecordUpdatePayload): Promise<DayRecordDetail | null> {
      if (this.saving) return null
      this.saving = true
      this.error = null
      try {
        const record = await updateRecordService(payload)
        this.upsertRecord(record)
        this.currentRecord = record
        this.monthCache = {}
        return record
      } catch (error) { this.error = errorMessage(error); return null } finally { this.saving = false }
    },
    async deleteRecord(id: string): Promise<boolean> {
      if (this.deleting) return false
      this.deleting = true
      this.error = null
      try {
        await deleteRecordWithMedia(id)
        const record = this.recordsById[id]
        if (record) delete this.recordsByDate[record.recordDate]
        delete this.recordsById[id]
        this.monthCache = {}
        if (this.currentRecord?.id === id) this.currentRecord = null
        return true
      } catch (error) { this.error = errorMessage(error); return false } finally { this.deleting = false }
    },
    clearCurrentRecord(): void { this.currentRecord = null },
    clearPrivateData(): void {
      monthAbortController?.abort()
      monthAbortController = null
      this.$reset()
    },
  },
})
