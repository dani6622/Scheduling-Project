const { generateSlots, mergeTimeWindows, generateSlotsForWindow } = require("../src/utils/slot-generator")

describe("Slot Generator", () => {
  describe("mergeTimeWindows", () => {
    test("merges overlapping windows", () => {
      const windows = [
        { start: "09:00", end: "12:00" },
        { start: "11:00", end: "14:00" },
      ]
      const merged = mergeTimeWindows(windows)
      expect(merged).toEqual([{ start: "09:00", end: "14:00" }])
    })

    test("keeps non-overlapping windows separate", () => {
      const windows = [
        { start: "09:00", end: "12:00" },
        { start: "14:00", end: "16:00" },
      ]
      const merged = mergeTimeWindows(windows)
      expect(merged).toEqual(windows)
    })

    test("handles empty array", () => {
      expect(mergeTimeWindows([])).toEqual([])
    })
  })

  describe("generateSlotsForWindow", () => {
    test("generates 30-minute slots correctly", () => {
      const slots = generateSlotsForWindow("2025-10-05", "09:00", "11:00", 30, "UTC")
      expect(slots).toHaveLength(4)
      expect(slots[0].start).toContain("2025-10-05T09:00:00")
      expect(slots[0].end).toContain("2025-10-05T09:30:00")
      expect(slots[3].start).toContain("2025-10-05T10:30:00")
      expect(slots[3].end).toContain("2025-10-05T11:00:00")
    })

    test("generates 60-minute slots correctly", () => {
      const slots = generateSlotsForWindow("2025-10-05", "09:00", "12:00", 60, "UTC")
      expect(slots).toHaveLength(3)
    })

    test("handles timezone conversion", () => {
      const slots = generateSlotsForWindow("2025-10-05", "09:00", "10:00", 30, "America/New_York")
      expect(slots).toHaveLength(2)
      // Times should be in America/New_York timezone
      expect(slots[0].start).toContain("-04:00") // EDT offset
    })
  })

  describe("generateSlots", () => {
    test("generates slots for weekly availability", () => {
      const availability = {
        monday: [{ start: "09:00", end: "12:00" }],
        tuesday: [{ start: "10:00", end: "16:00" }],
      }

      const slots = generateSlots({
        availability,
        exceptions: [],
        fromDate: "2025-10-06", // Monday
        toDate: "2025-10-07", // Tuesday
        slotDuration: 30,
        timezone: "UTC",
      })

      // Monday: 09:00-12:00 = 6 slots, Tuesday: 10:00-16:00 = 12 slots
      expect(slots.length).toBeGreaterThan(0)
    })

    test("applies blackout exceptions", () => {
      const availability = {
        monday: [{ start: "09:00", end: "17:00" }],
      }

      const exceptions = [
        {
          type: "blackout",
          startDate: "2025-10-06",
          endDate: "2025-10-06",
        },
      ]

      const slots = generateSlots({
        availability,
        exceptions,
        fromDate: "2025-10-06",
        toDate: "2025-10-06",
        slotDuration: 30,
        timezone: "UTC",
      })

      expect(slots).toHaveLength(0)
    })

    test("applies opening exceptions", () => {
      const availability = {
        sunday: [], // No regular availability on Sunday
      }

      const exceptions = [
        {
          type: "opening",
          startDate: "2025-10-12",
          endDate: "2025-10-12",
          timeWindows: [{ start: "18:00", end: "20:00" }],
        },
      ]

      const slots = generateSlots({
        availability,
        exceptions,
        fromDate: "2025-10-12", // Sunday
        toDate: "2025-10-12",
        slotDuration: 30,
        timezone: "UTC",
      })

      expect(slots.length).toBe(4) // 18:00-20:00 = 4 slots
    })

    test("handles multi-day blackout", () => {
      const availability = {
        monday: [{ start: "09:00", end: "17:00" }],
        tuesday: [{ start: "09:00", end: "17:00" }],
        wednesday: [{ start: "09:00", end: "17:00" }],
      }

      const exceptions = [
        {
          type: "blackout",
          startDate: "2025-10-05",
          endDate: "2025-10-07",
        },
      ]

      const slots = generateSlots({
        availability,
        exceptions,
        fromDate: "2025-10-05",
        toDate: "2025-10-08",
        slotDuration: 30,
        timezone: "UTC",
      })

      // Only Wednesday (Oct 8) should have slots
      const oct8Slots = slots.filter((s) => s.start.includes("2025-10-08"))
      expect(oct8Slots.length).toBeGreaterThan(0)

      const blackoutSlots = slots.filter(
        (s) => s.start.includes("2025-10-05") || s.start.includes("2025-10-06") || s.start.includes("2025-10-07"),
      )
      expect(blackoutSlots).toHaveLength(0)
    })
  })
})
