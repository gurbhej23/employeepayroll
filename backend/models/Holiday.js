
const mongoose = require("mongoose");

const holidaySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        date: {
            type: Date,
            required: true
        },

        type: {
            type: String,
            enum: [
                "PUBLIC",
                "NATIONAL",
                "FESTIVAL",
                "COMPANY"
            ],
            default: "PUBLIC"
        },

        description: {
            type: String,
            default: null,
            trim: true
        },

        isActive: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        collection: "holidays",
        timestamps: true
    }
);
 
holidaySchema.index(
    { date: 1, name: 1 },
    { unique: true }
);

const Holiday = mongoose.model("Holiday", holidaySchema);

module.exports = Holiday;
