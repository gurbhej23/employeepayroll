const mongoose = require('mongoose')

const roleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        uppercase: true
    },
    permissions: {
        type: [String],
        default: []
    },
    description: {
        type: String,

    },
    isActive: {
        type: Boolean,
        default: true
    },

}, {
    collection: "roles",
    timestamps: true
})

const Role = mongoose.model("Role", roleSchema)

module.exports = Role;