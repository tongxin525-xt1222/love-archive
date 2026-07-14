import type { CalendarCell, CalendarMonthRange } from '@/types/records'

export interface LocalDateParts { year: number; month: number; day: number }

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

export const parseLocalDate = (date: string): LocalDateParts => {
  const match = datePattern.exec(date)
  if (!match) throw new Error('日期必须使用 YYYY-MM-DD 格式。')
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new Error('日期无效。')
  }
  return { year, month, day }
}

const pad = (value: number): string => String(value).padStart(2, '0')
const fromDayNumber = (value: number): string => {
  const date = new Date(value * DAY_MS)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}
const toDayNumber = (date: string): number => {
  const { year, month, day } = parseLocalDate(date)
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS)
}

export const formatLocalDate = (value: Date = new Date(), timezone = 'Asia/Shanghai'): string => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export const addLocalDays = (date: string, amount: number): string => fromDayNumber(toDayNumber(date) + amount)
export const isSameLocalDate = (left: string, right: string): boolean => left === right

export const calculateRelationshipDay = (startDate: string, recordDate: string): number => {
  const result = toDayNumber(recordDate) - toDayNumber(startDate) + 1
  if (result < 1) throw new Error('记录日期不能早于恋爱开始日期。')
  return result
}

export const getWeekdayText = (date: string): string => {
  const labels = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const { year, month, day } = parseLocalDate(date)
  return labels[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? ''
}

export const getMonthCalendarRange = (year: number, month: number): CalendarMonthRange => {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) throw new Error('月份无效。')
  const monthStart = `${year}-${pad(month)}-01`
  const monthEndDate = new Date(Date.UTC(year, month, 0))
  const monthEnd = `${year}-${pad(month)}-${pad(monthEndDate.getUTCDate())}`
  const weekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const mondayOffset = (weekday + 6) % 7
  const gridStart = addLocalDays(monthStart, -mondayOffset)
  return {
    year, month, monthKey: `${year}-${pad(month)}`, monthStart, monthEnd,
    gridStart, gridEnd: addLocalDays(gridStart, 41),
  }
}

export const buildCalendarCells = (
  range: CalendarMonthRange,
  today: string,
  relationshipStartDate: string,
): CalendarCell[] => Array.from({ length: 42 }, (_, index) => {
  const date = addLocalDays(range.gridStart, index)
  return {
    date,
    dayNumber: parseLocalDate(date).day,
    isCurrentMonth: date.slice(0, 7) === range.monthKey,
    isToday: date === today,
    isRelationshipStart: date === relationshipStartDate,
    isDay52: date === addLocalDays(relationshipStartDate, 51),
  }
})
