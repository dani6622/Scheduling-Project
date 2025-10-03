# Scheduling Platform API

A serverless scheduling platform API built with Node.js, AWS Lambda, API Gateway, and DynamoDB.

## Features

- Create schedules with weekly availability templates
- Define time windows for each day of the week
- Add exceptions (blackouts or one-off openings)
- Fetch available time slots with timezone support
- Validation for date ranges and time formats
- Unit tested slot generation logic

## API Endpoints

### 1. Create Schedule
\`\`\`
POST /schedules
\`\`\`

**Request Body:**
\`\`\`json
{
  "name": "Dr. Smith's Schedule",
  "timezone": "America/New_York",
  "slotDuration": 30
}
\`\`\`

**Response:**
\`\`\`json
{
  "id": "uuid",
  "name": "Dr. Smith's Schedule",
  "timezone": "America/New_York",
  "slotDuration": 30,
  "createdAt": "2025-10-01T12:00:00.000Z"
}
\`\`\`

### 2. Update Weekly Availability
\`\`\`
PUT /schedules/{id}/availability
\`\`\`

**Request Body:**
\`\`\`json
{
  "availability": {
    "1": [{ "start": "09:00", "end": "12:00" }],
    "2": [{ "start": "10:00", "end": "16:00" }],
    "5": [
      { "start": "09:00", "end": "12:00" },
      { "start": "14:00", "end": "17:00" }
    ]
  }
}
\`\`\`

Days: 1=Monday, 2=Tuesday, ..., 7=Sunday

### 3. Add Exception
\`\`\`
POST /schedules/{id}/exceptions
\`\`\`

**Blackout Example:**
\`\`\`json
{
  "type": "blackout",
  "startDate": "2025-10-05",
  "endDate": "2025-10-07"
}
\`\`\`

**Opening Example:**
\`\`\`json
{
  "type": "opening",
  "startDate": "2025-10-12",
  "endDate": "2025-10-12",
  "timeWindows": [
    { "start": "18:00", "end": "20:00" }
  ]
}
\`\`\`

### 4. Get Available Slots
\`\`\`
GET /schedules/{id}/slots?from=2025-10-01&to=2025-10-31&timezone=America/New_York
\`\`\`

**Response:**
\`\`\`json
{
  "scheduleId": "uuid",
  "from": "2025-10-01",
  "to": "2025-10-31",
  "timezone": "America/New_York",
  "slots": [
    {
      "start": "2025-10-01T09:00:00.000-04:00",
      "end": "2025-10-01T09:30:00.000-04:00"
    }
  ]
}
\`\`\`

## Setup

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Deploy to AWS:
\`\`\`bash
npm run deploy
\`\`\`

3. Run locally:
\`\`\`bash
npm run local
\`\`\`

## Testing

Run unit tests:
\`\`\`bash
npm test
\`\`\`

Run tests in watch mode:
\`\`\`bash
\`\`\`
npm run test:watch

## Time Handling

- All times are stored in UTC in the database
- Weekly availability uses 24-hour format (HH:MM)
- Slots are returned in the requested timezone (ISO 8601 format)
- Date range queries are limited to 31 days maximum

## Validation

- Schedule names are required
- Time windows must have valid start/end times (HH:MM format)
- Start time must be before end time
- Date ranges cannot exceed 31 days
- Dates must be in YYYY-MM-DD format
