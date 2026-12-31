const AttendancePolicy = require("../models/AttendancePolicy");
const CompanySettings = require("../models/CompanySetting");

const DEFAULT_POLICY = Object.freeze({
    officeStartTime: "09:00",
    officeEndTime: "18:00",
    gracePeriodMinutes: 15,
    requiredDailyWorkingHours: 9,
    halfDayMinimumHours: 4.5,
    halfDayCheckInCutoff: "13:00",
    timezone: "Asia/Kolkata",
    attendanceFinalizationTime: "18:15",
    workingDays: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"]
});

const getAttendancePolicy = async () => {
    let policy = await AttendancePolicy.findOne({ key: "global" });
    if (policy) return policy;

    const companySettings = await CompanySettings.findOne();
    const initialValues = {
        ...DEFAULT_POLICY,
        officeStartTime: companySettings?.officeStartTime || DEFAULT_POLICY.officeStartTime,
        officeEndTime: companySettings?.officeEndTime || DEFAULT_POLICY.officeEndTime,
        timezone: companySettings?.timezone || DEFAULT_POLICY.timezone,
        workingDays: companySettings?.workingDays?.length
            ? companySettings.workingDays
            : DEFAULT_POLICY.workingDays,
        attendanceFinalizationTime:
            companySettings?.officeEndTime || DEFAULT_POLICY.attendanceFinalizationTime
    };

    policy = await AttendancePolicy.findOneAndUpdate(
        { key: "global" },
        { $setOnInsert: initialValues },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return policy;
};

const getDateKeyInTimezone = (value, timezone = "Asia/Kolkata") => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date(value));
    const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
    return `${values.year}-${values.month}-${values.day}`;
};

const getStoredDateKey = (value) => {
    if (!value) return null;
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

const dateKeyToDate = (dateKey) => new Date(`${dateKey}T00:00:00.000Z`);

const addDateKeyDays = (dateKey, amount) => {
    const date = dateKeyToDate(dateKey);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
};

const getWeekdayName = (dateKey) => {
    const weekday = dateKeyToDate(dateKey).getUTCDay();
    return ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][weekday];
};

const isScheduledWorkday = (dateKey, workingDays = DEFAULT_POLICY.workingDays) =>
    workingDays.includes(getWeekdayName(dateKey));

const parseTimeToSeconds = (time) => {
    if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 3600 + minutes * 60;
};

const getLocalSecondsOfDay = (value, timezone = "Asia/Kolkata") => {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date(value));
    const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, Number(part)]));
    return values.hour * 3600 + values.minute * 60 + values.second;
};

const getLateMetrics = (checkIn, policy) => {
    if (!checkIn) return { isLate: false, lateMinutes: 0 };
    const officeStart = parseTimeToSeconds(policy.officeStartTime) ?? 9 * 3600;
    const graceSeconds = Math.max(0, Number(policy.gracePeriodMinutes) || 0) * 60;
    const lateSeconds = getLocalSecondsOfDay(checkIn, policy.timezone) - officeStart - graceSeconds;
    return lateSeconds > 0
        ? { isLate: true, lateMinutes: Math.ceil(lateSeconds / 60) }
        : { isLate: false, lateMinutes: 0 };
};

const calculateWorkMetrics = (checkIn, checkOut, policy) => {
    if (!checkIn || !checkOut) {
        return { workingMinutes: 0, workingHours: 0, overtimeMinutes: 0, overtimeHours: 0 };
    }

    const elapsed = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    if (!Number.isFinite(elapsed) || elapsed <= 0) {
        return { workingMinutes: 0, workingHours: 0, overtimeMinutes: 0, overtimeHours: 0 };
    }

    const workingMinutes = Math.floor(elapsed / 60000);
    const requiredMinutes = Math.round(Number(policy.requiredDailyWorkingHours) * 60);
    const overtimeMinutes = Math.max(0, workingMinutes - requiredMinutes);
    return {
        workingMinutes,
        workingHours: Number((workingMinutes / 60).toFixed(2)),
        overtimeMinutes,
        overtimeHours: Number((overtimeMinutes / 60).toFixed(2))
    };
};

const getWorkdayStatus = (workingMinutes, isLate, policy, checkIn = null) => {
    const fullDayMinutes = Math.round(
        Number(policy.requiredDailyWorkingHours) * 60
    );

    const halfDayMinutes = Math.round(DEFAULT_POLICY.halfDayMinimumHours * 60);

    if (workingMinutes < halfDayMinutes) {
        return "ABSENT";
    }

    const checkInSeconds = checkIn
        ? getLocalSecondsOfDay(checkIn, policy.timezone)
        : null;
    const halfDayCutoff = parseTimeToSeconds(
        policy.halfDayCheckInCutoff || DEFAULT_POLICY.halfDayCheckInCutoff
    );
    if (checkInSeconds !== null && halfDayCutoff !== null && checkInSeconds > halfDayCutoff) {
        return "HALF_DAY";
    }

    if (workingMinutes < fullDayMinutes) {
        return "HALF_DAY";
    }

    return isLate ? "LATE" : "PRESENT";
};

module.exports = {
    DEFAULT_POLICY,
    getAttendancePolicy,
    getDateKeyInTimezone,
    getStoredDateKey,
    dateKeyToDate,
    addDateKeyDays,
    isScheduledWorkday,
    parseTimeToSeconds,
    getLocalSecondsOfDay,
    getLateMetrics,
    calculateWorkMetrics,
    getWorkdayStatus
};
