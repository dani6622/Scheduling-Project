const { DynamoDBClient } = require("@aws-sdk/client-dynamodb")
const { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, QueryCommand } = require("@aws-sdk/lib-dynamodb")
const { generateSlots } = require("../utils/slot-generator")

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" })
const docClient = DynamoDBDocumentClient.from(client)

const SCHEDULES_TABLE = process.env.SCHEDULES_TABLE || "schedules"
const EXCEPTIONS_TABLE = process.env.EXCEPTIONS_TABLE || "exceptions"

// Create a new schedule
async function createSchedule(schedule) {
  await docClient.send(
    new PutCommand({
      TableName: SCHEDULES_TABLE,
      Item: schedule,
    }),
  )
  return schedule
}

// Get schedule by ID
async function getSchedule(scheduleId) {
  const result = await docClient.send(
    new GetCommand({
      TableName: SCHEDULES_TABLE,
      Key: { id: scheduleId },
    }),
  )
  return result.Item
}

// Update weekly availability for a schedule
async function updateAvailability(scheduleId, availability) {
  await docClient.send(
    new UpdateCommand({
      TableName: SCHEDULES_TABLE,
      Key: { id: scheduleId },
      UpdateExpression: "SET availability = :availability, updatedAt = :updatedAt",
      ExpressionAttributeValues: {
        ":availability": availability,
        ":updatedAt": new Date().toISOString(),
      },
    }),
  )
}

// Add an exception (blackout or opening)
async function addException(exception) {
  await docClient.send(
    new PutCommand({
      TableName: EXCEPTIONS_TABLE,
      Item: exception,
    }),
  )
  return exception
}

// Get all exceptions for a schedule
async function getExceptions(scheduleId) {
  const result = await docClient.send(
    new QueryCommand({
      TableName: EXCEPTIONS_TABLE,
      KeyConditionExpression: "scheduleId = :scheduleId",
      ExpressionAttributeValues: {
        ":scheduleId": scheduleId,
      },
    }),
  )
  return result.Items || []
}

// Get available slots for a date range
async function getAvailableSlots(scheduleId, fromDate, toDate, timezone = "UTC") {
  const schedule = await getSchedule(scheduleId)
  if (!schedule) {
    throw new Error("Schedule not found")
  }

  const exceptions = await getExceptions(scheduleId)

  const slots = generateSlots({
    availability: schedule.availability || {},
    exceptions,
    fromDate,
    toDate,
    slotDuration: schedule.slotDuration || 30,
    timezone: timezone || schedule.timezone || "UTC",
  })

  return slots
}

module.exports = {
  createSchedule,
  getSchedule,
  updateAvailability,
  addException,
  getExceptions,
  getAvailableSlots,
}
