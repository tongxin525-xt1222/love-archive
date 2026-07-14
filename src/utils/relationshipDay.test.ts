import { describe, expect, it } from 'vitest'
import {
  buildCalendarCells,
  calculateRelationshipDay,
  formatLocalDate,
  getMonthCalendarRange,
  getWeekdayText,
} from './relationshipDay'

describe('calculateRelationshipDay', () => {
  it('把开始日期计为 Day 0', () => {
    expect(calculateRelationshipDay('2026-05-25', '2026-05-25')).toBe(0)
  })

  it('第二天为 Day 1', () => {
    expect(calculateRelationshipDay('2026-05-25', '2026-05-26')).toBe(1)
  })

  it('跨月计算且不受浏览器时区影响', () => {
    expect(calculateRelationshipDay('2026-05-25', '2026-07-15')).toBe(51)
    expect(calculateRelationshipDay('2026-05-25', '2026-07-16')).toBe(52)
  })

  it('日历只在 2026-07-16 标记 Day 52', () => {
    const cells = buildCalendarCells(getMonthCalendarRange(2026, 7), '2026-07-15', '2026-05-25')
    expect(cells.find(cell => cell.date === '2026-07-15')).toMatchObject({ isToday: true, isDay52: false })
    expect(cells.find(cell => cell.date === '2026-07-16')).toMatchObject({ isDay52: true })
  })

  it('拒绝不存在的日期', () => {
    expect(() => calculateRelationshipDay('2026-02-30', '2026-03-01')).toThrow('日期无效')
  })

  it('正确跨年并处理闰年二月', () => {
    expect(calculateRelationshipDay('2023-12-31', '2024-01-01')).toBe(1)
    expect(calculateRelationshipDay('2024-02-28', '2024-03-01')).toBe(2)
    expect(getMonthCalendarRange(2024, 2).monthEnd).toBe('2024-02-29')
  })

  it('月历固定六行并以周一开始', () => {
    const mondayMonth = getMonthCalendarRange(2024, 1)
    expect(mondayMonth.gridStart).toBe('2024-01-01')
    expect(mondayMonth.gridEnd).toBe('2024-02-11')
    const sundayMonth = getMonthCalendarRange(2023, 10)
    expect(sundayMonth.gridStart).toBe('2023-09-25')
    expect(buildCalendarCells(sundayMonth, '2023-10-01', '2023-10-01')).toHaveLength(42)
    expect(getWeekdayText('2023-10-01')).toBe('星期日')
  })

  it('按指定时区格式化同一瞬间', () => {
    const instant = new Date('2026-07-15T16:30:00Z')
    expect(formatLocalDate(instant, 'Asia/Shanghai')).toBe('2026-07-16')
    expect(formatLocalDate(instant, 'America/Los_Angeles')).toBe('2026-07-15')
  })
})
