const { DateTime } = require("luxon")

// Validate schedule creation
function validateSchedule(data) {
  if (!data.name || typeof data.name !== "string") {
    return { valid: false, error: "Schedule name is required" }
  }

  if (data.slotDuration && (typeof data.slotDuration !== "number" || data.slotDuration < 1)) {
    return { valid: false, error: "Slot duration must be a positive number" }
  }

  if (data.timezone && !isValidTimezone(data.timezone)) {
    return { valid: false, error: "Invalid timezone" }
  }

  return { valid: true }
}

// Validate availability update
function validateAvailability(data) {
  if (!data.availability || typeof data.availability !== "object") {
    return { valid: false, error: "Availability object is required" }
  }

  const validDays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

  for (const [day, windows] of Object.entries(data.availability)) {
    if (!validDays.includes(day.toLowerCase())) {
      return { valid: false, error: `Invalid day: ${day}` }
    }

    if (!Array.isArray(windows)) {
      return { valid: false, error: `Availability for ${day} must be an array` }
    }

    for (const window of windows) {
      if (!window.start || !window.end) {
        return { valid: false, error: "Each time window must have start and end times" }
      }

      if (!isValidTime(window.start) || !isValidTime(window.end)) {
        return { valid: false, error: "Invalid time format. Use HH:MM (24-hour)" }
      }

      if (window.start >= window.end) {
        return { valid: false, error: "Start time must be before end time" }
      }
    }
  }

  return { valid: true }
}

// Validate exception
function validateException(data) {
  if (!data.type || !["blackout", "opening"].includes(data.type)) {
    return { valid: false, error: 'Exception type must be "blackout" or "opening"' }
  }

  if (!data.startDate || !data.endDate) {
    return { valid: false, error: "Start date and end date are required" }
  }

  if (!isValidDate(data.startDate) || !isValidDate(data.endDate)) {
    return { valid: false, error: "Invalid date format. Use YYYY-MM-DD" }
  }

  if (data.startDate > data.endDate) {
    return { valid: false, error: "Start date must be before or equal to end date" }
  }

  if (data.type === "opening") {
    if (!data.timeWindows || !Array.isArray(data.timeWindows)) {
      return { valid: false, error: "Opening exceptions must include timeWindows array" }
    }

    for (const window of data.timeWindows) {
      if (!window.start || !window.end) {
        return { valid: false, error: "Each time window must have start and end times" }
      }

      if (!isValidTime(window.start) || !isValidTime(window.end)) {
        return { valid: false, error: "Invalid time format. Use HH:MM (24-hour)" }
      }
    }
  }

  return { valid: true }
}

// Validate slot query parameters
function validateSlotQuery(data) {
  if (!data.from || !data.to) {
    return { valid: false, error: 'Both "from" and "to" query parameters are required' }
  }

  if (!isValidDate(data.from) || !isValidDate(data.to)) {
    return { valid: false, error: "Invalid date format. Use YYYY-MM-DD" }
  }

  const from = DateTime.fromISO(data.from)
  const to = DateTime.fromISO(data.to)

  if (from > to) {
    return { valid: false, error: '"from" date must be before or equal to "to" date' }
  }

  const daysDiff = to.diff(from, "days").days
  if (daysDiff > 31) {
    return { valid: false, error: "Date range cannot exceed 31 days" }
  }

  return { valid: true }
}

// Helper: Validate date format (YYYY-MM-DD)
function isValidDate(dateStr) {
  const date = DateTime.fromISO(dateStr)
  return date.isValid
}

// Helper: Validate time format (HH:MM)
function isValidTime(timeStr) {
  const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/
  return timeRegex.test(timeStr)
}

// Helper: Validate timezone
function isValidTimezone(tz) {
  try {
    DateTime.local().setZone(tz)
    return true
  } catch {
    return false
  }
}

module.exports = {
  validateSchedule,
  validateAvailability,
  validateException,
  validateSlotQuery,
}
