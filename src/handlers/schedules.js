const { v4: uuidv4 } = require("uuid")
const scheduleService = require("../services/schedule-service")
const { validateSchedule, validateAvailability, validateException, validateSlotQuery } = require("../utils/validation")

// Helper to create API response
const response = (statusCode, body) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  },
  body: JSON.stringify(body),
})

// POST /schedules - Create a new schedule
exports.createSchedule = async (event) => {
  try {
    const body = JSON.parse(event.body)

    const validation = validateSchedule(body)
    if (!validation.valid) {
      return response(400, { error: validation.error })
    }

    const schedule = {
      id: uuidv4(),
      name: body.name,
      timezone: body.timezone || "UTC",
      slotDuration: body.slotDuration || 30,
      createdAt: new Date().toISOString(),
    }

    await scheduleService.createSchedule(schedule)
    return response(201, schedule)
  } catch (error) {
    console.error("Error creating schedule:", error)
    return response(500, { error: "Internal server error" })
  }
}

// PUT /schedules/{id}/availability - Set weekly availability
exports.updateAvailability = async (event) => {
  try {
    const scheduleId = event.pathParameters.id
    const body = JSON.parse(event.body)

    const validation = validateAvailability(body)
    if (!validation.valid) {
      return response(400, { error: validation.error })
    }

    await scheduleService.updateAvailability(scheduleId, body.availability)
    return response(200, {
      scheduleId,
      availability: body.availability,
      message: "Availability updated successfully",
    })
  } catch (error) {
    console.error("Error updating availability:", error)
    return response(500, { error: "Internal server error" })
  }
}

// POST /schedules/{id}/exceptions - Add exception (blackout or opening)
exports.addException = async (event) => {
  try {
    const scheduleId = event.pathParameters.id
    const body = JSON.parse(event.body)

    const validation = validateException(body)
    if (!validation.valid) {
      return response(400, { error: validation.error })
    }

    const exception = {
      id: uuidv4(),
      scheduleId,
      type: body.type, // 'blackout' or 'opening'
      startDate: body.startDate,
      endDate: body.endDate,
      timeWindows: body.timeWindows || null,
      createdAt: new Date().toISOString(),
    }

    await scheduleService.addException(exception)
    return response(201, exception)
  } catch (error) {
    console.error("Error adding exception:", error)
    return response(500, { error: "Internal server error" })
  }
}

// GET /schedules/{id}/slots?from=YYYY-MM-DD&to=YYYY-MM-DD&timezone=America/New_York
exports.getSlots = async (event) => {
  try {
    const scheduleId = event.pathParameters.id
    const { from, to, timezone } = event.queryStringParameters || {}

    const validation = validateSlotQuery({ from, to })
    if (!validation.valid) {
      return response(400, { error: validation.error })
    }

    const slots = await scheduleService.getAvailableSlots(scheduleId, from, to, timezone,)

    return response(200, {
      scheduleId,
      from,
      to,
      timezone: timezone || "UTC",
      
      slots,
      count: slots.length,
    })
  } catch (error) {
    console.error("Error fetching slots:", error)
    return response(500, { error: "Internal server error" })
  }
}
