const { DateTime } = require("luxon")

/**
 * Generate available time slots based on availability, exceptions, and date range
 */
function generateSlots({ availability, exceptions, fromDate, toDate, slotDuration, timezone }) {
  const slots = []
  const start = DateTime.fromISO(fromDate, { zone: "UTC" }).startOf("day")
  const end = DateTime.fromISO(toDate, { zone: "UTC" }).endOf("day")

  let currentDate = start

  while (currentDate <= end) {
    const dayOfWeek = currentDate.weekdayLong.toLowerCase() // 'monday', 'tuesday', etc.
    const dateStr = currentDate.toISODate()

    // Get base availability for this day of week
    let dayWindows = availability[dayOfWeek] || []

    // Apply exceptions for this date
    const applicableExceptions = exceptions.filter((ex) => {
      const exStart = DateTime.fromISO(ex.startDate, { zone: "UTC" })
      const exEnd = DateTime.fromISO(ex.endDate, { zone: "UTC" })
      return currentDate >= exStart && currentDate <= exEnd
    })

    // Process exceptions
    for (const exception of applicableExceptions) {
      if (exception.type === "blackout") {
        // Remove all availability for blackout
        dayWindows = []
      } else if (exception.type === "opening" && exception.timeWindows) {
        // Add opening windows
        dayWindows = [...dayWindows, ...exception.timeWindows]
      }
    }

    // Merge overlapping windows and generate slots
    const mergedWindows = mergeTimeWindows(dayWindows)

    for (const window of mergedWindows) {
      const windowSlots = generateSlotsForWindow(dateStr, window.start, window.end, slotDuration, timezone)
      slots.push(...windowSlots)
    }

    currentDate = currentDate.plus({ days: 1 })
  }

  return slots
}

/**
 * Merge overlapping time windows
 */
function mergeTimeWindows(windows) {
  if (windows.length === 0) return []

  // Sort by start time
  const sorted = [...windows].sort((a, b) => a.start.localeCompare(b.start))
  const merged = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i]
    const last = merged[merged.length - 1]

    if (current.start <= last.end) {
      // Overlapping or adjacent - merge
      last.end = current.end > last.end ? current.end : last.end
    } else {
      merged.push(current)
    }
  }

  return merged
}

/**
 * Generate individual slots for a time window
 */
function generateSlotsForWindow(date, startTime, endTime, duration, timezone) {
  const slots = []

  // Parse times in UTC
  const start = DateTime.fromISO(`${date}T${startTime}`, { zone: "UTC" })
  const end = DateTime.fromISO(`${date}T${endTime}`, { zone: "UTC" })

  let current = start

  while (current.plus({ minutes: duration }) <= end) {
    const slotEnd = current.plus({ minutes: duration })

    // Convert to requested timezone for output
    const slotInTz = current.setZone(timezone)
    const slotEndInTz = slotEnd.setZone(timezone)

    slots.push({
      start: slotInTz.toISO(),
      end: slotEndInTz.toISO(),
    })

    current = slotEnd
  }

  return slots
}

module.exports = {
  generateSlots,
  mergeTimeWindows,
  generateSlotsForWindow,
}
