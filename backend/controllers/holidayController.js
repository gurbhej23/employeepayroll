
const mongoose = require("mongoose");
const Holiday = require("../models/Holiday");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

// 1. Create Holiday
const createHoliday = async (req, res) => {
    try {
        const { name, date, type, description } = req.body;

        if (!name || !date) {
            return res.status(400).json({
                success: false,
                message: "Holiday name and date are required"
            });
        }

        const holidayDate = new Date(date);

        if (isNaN(holidayDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid holiday date"
            });
        }

        const holiday = await Holiday.create({
            name,
            date: holidayDate,
            type,
            description,
            createdBy: req.user.userId
        });

        return res.status(201).json({
            success: true,
            message: "Holiday created successfully",
            holiday
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This holiday already exists on this date"
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Get All Active Holidays
const getAllHolidays = async (req, res) => {
    try {
        const filter = {
            isActive: true
        };
        const { page, limit, skip } = getPagination(req.query);
        const holidayQuery = Holiday.find(filter);
        if (req.query.view === "stats") {
            holidayQuery.select("-_id date type");
        } else if (req.query.view === "calendar") {
            holidayQuery.select("_id name date type description");
        } else if (req.query.view === "list") {
            holidayQuery
                .select("_id name date type description createdBy")
                .populate("createdBy", "fullName email");
        } else {
            holidayQuery.populate("createdBy", "fullName email");
        }

        const [holidays, totalItems] = await Promise.all([
            holidayQuery
                .sort({ date: 1 })
                .skip(skip)
                .limit(limit),
            Holiday.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            holidays,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Get Holiday By ID
const getHolidayById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid holiday ID"
            });
        }

        const holiday = await Holiday.findOne({
            _id: id,
            isActive: true
        }).populate("createdBy", "fullName email");

        if (!holiday) {
            return res.status(404).json({
                success: false,
                message: "Holiday not found"
            });
        }

        return res.status(200).json({
            success: true,
            holiday
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Update Holiday
const updateHoliday = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, date, type, description } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid holiday ID"
            });
        }

        const holiday = await Holiday.findOne({
            _id: id,
            isActive: true
        });

        if (!holiday) {
            return res.status(404).json({
                success: false,
                message: "Holiday not found"
            });
        }

        if (name !== undefined) holiday.name = name;
        if (type !== undefined) holiday.type = type;
        if (description !== undefined) holiday.description = description;

        if (date !== undefined) {
            const holidayDate = new Date(date);

            if (isNaN(holidayDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid holiday date"
                });
            }

            holiday.date = holidayDate;
        }

        await holiday.save();

        return res.status(200).json({
            success: true,
            message: "Holiday updated successfully",
            holiday
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Another holiday already exists on this date with this name"
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Delete Holiday (Soft Delete)
const deleteHoliday = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid holiday ID"
            });
        }

        const holiday = await Holiday.findOne({
            _id: id,
            isActive: true
        });

        if (!holiday) {
            return res.status(404).json({
                success: false,
                message: "Holiday not found"
            });
        }

        holiday.isActive = false;

        await holiday.save();

        return res.status(200).json({
            success: true,
            message: "Holiday deactivated successfully",
            holiday
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createHoliday,
    getAllHolidays,
    getHolidayById,
    updateHoliday,
    deleteHoliday
};
