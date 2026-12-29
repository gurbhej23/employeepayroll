const AttendancePolicy = require("../models/AttendancePolicy");
const CompanySettings = require("../models/CompanySetting");
const { getAttendancePolicy } = require("../utils/attendancePolicy");

const TIME_FIELDS = ["officeStartTime", "officeEndTime", "attendanceFinalizationTime"];
const WEEKDAYS = [
    "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"
];

const getAttendanceSettings = async (req, res) => {
    try {
        const settings = await getAttendancePolicy();
        return res.status(200).json({ success: true, settings });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const getPublicAttendancePolicy = async (_req, res) => {
    try {
        const policy = await getAttendancePolicy();
        return res.status(200).json({
            success: true,
            policy: {
                officeStartTime: policy.officeStartTime,
                officeEndTime: policy.officeEndTime,
                gracePeriodMinutes: policy.gracePeriodMinutes,
                requiredDailyWorkingHours: policy.requiredDailyWorkingHours,
                halfDayMinimumHours: policy.halfDayMinimumHours,
                timezone: policy.timezone,
                attendanceFinalizationTime: policy.attendanceFinalizationTime,
                workingDays: policy.workingDays
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const updateAttendanceSettings = async (req, res) => {
    try {
        const allowedFields = [
            ...TIME_FIELDS,
            "gracePeriodMinutes",
            "requiredDailyWorkingHours",
            "halfDayMinimumHours",
            "timezone",
            "workingDays"
        ];
        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }

        if (!Object.keys(updates).length) {
            return res.status(400).json({ success: false, message: "Provide at least one attendance setting." });
        }

        for (const field of TIME_FIELDS) {
            if (updates[field] !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(updates[field])) {
                return res.status(400).json({ success: false, message: `${field} must use HH:mm format.` });
            }
        }

        if (updates.timezone !== undefined) {
            if (typeof updates.timezone !== "string" || !updates.timezone.trim()) {
                return res.status(400).json({ success: false, message: "A valid timezone is required." });
            }
            try {
                new Intl.DateTimeFormat("en-US", { timeZone: updates.timezone }).format(new Date());
            } catch {
                return res.status(400).json({ success: false, message: "Timezone must be a valid IANA timezone." });
            }
            updates.timezone = updates.timezone.trim();
        }

        if (updates.gracePeriodMinutes !== undefined) {
            updates.gracePeriodMinutes = Number(updates.gracePeriodMinutes);
            if (!Number.isInteger(updates.gracePeriodMinutes) || updates.gracePeriodMinutes < 0 || updates.gracePeriodMinutes > 240) {
                return res.status(400).json({ success: false, message: "Grace period must be between 0 and 240 minutes." });
            }
        }

        for (const field of ["requiredDailyWorkingHours", "halfDayMinimumHours"]) {
            if (updates[field] !== undefined) updates[field] = Number(updates[field]);
        }

        const current = await AttendancePolicy.findOne({ key: "global" });
        const fullDayHours = updates.requiredDailyWorkingHours ?? current?.requiredDailyWorkingHours ?? 9;
        const halfDayHours = updates.halfDayMinimumHours ?? current?.halfDayMinimumHours ?? 4.5;
        if (!Number.isFinite(fullDayHours) || fullDayHours < 1 || fullDayHours > 24) {
            return res.status(400).json({ success: false, message: "Required daily hours must be between 1 and 24." });
        }
        if (!Number.isFinite(halfDayHours) || halfDayHours < 0.5 || halfDayHours >= fullDayHours) {
            return res.status(400).json({ success: false, message: "Half-day minimum hours must be positive and less than required daily hours." });
        }

        if (updates.workingDays !== undefined) {
            if (!Array.isArray(updates.workingDays) || !updates.workingDays.length || updates.workingDays.some((day) => !WEEKDAYS.includes(day))) {
                return res.status(400).json({ success: false, message: "Select at least one valid working day." });
            }
            updates.workingDays = [...new Set(updates.workingDays)];
        }

        const settings = await AttendancePolicy.findOneAndUpdate(
            { key: "global" },
            { $set: { ...updates, updatedBy: req.user.userId } },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        ).populate("updatedBy", "fullName email");

        // Keep the pre-existing company settings fields in sync for older screens/API consumers.
        await CompanySettings.updateOne(
            {},
            { $set: {
                officeStartTime: settings.officeStartTime,
                officeEndTime: settings.officeEndTime,
                timezone: settings.timezone,
                workingDays: settings.workingDays,
                updatedBy: req.user.userId
            } }
        );

        return res.status(200).json({ success: true, message: "Attendance settings saved.", settings });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { getAttendanceSettings, getPublicAttendancePolicy, updateAttendanceSettings };
