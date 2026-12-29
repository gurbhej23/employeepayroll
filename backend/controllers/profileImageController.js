
const Employee = require("../models/Employee");
const cloudinary = require("../config/cloudinary");

// ==================================
// UPLOAD PROFILE IMAGE
// ==================================

const uploadProfileImage = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image"
            });
        }

        const isEmployee = req.user.role === "EMPLOYEE";

        if (isEmployee) {
            const user = await require("../models/User").findById(req.user.userId);

            if (!user || !user.employeeId) {
                return res.status(403).json({
                    success: false,
                    message: "Employee profile not linked to your account"
                });
            }

            if (user.employeeId.toString() !== employeeId) {
                return res.status(403).json({
                    success: false,
                    message: "You can only update your own profile picture"
                });
            }
        }

        // Find employee
        const employee = await Employee.findOne({
            _id: employeeId,
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        // Upload image to Cloudinary
        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "employee-payroll/profile-images",
                    resource_type: "image"
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );

            stream.end(req.file.buffer);
        });

        const oldImage = employee.profileImage;

        // Save new image URL
        employee.profileImage = uploadResult.secure_url;
        await employee.save();

        // Delete old Cloudinary image if it belongs to our folder
        if (oldImage) {
            try {
                const oldUrl = new URL(oldImage);

                if (
                    oldUrl.hostname === "res.cloudinary.com" &&
                    oldUrl.pathname.includes("/employee-payroll/profile-images/")
                ) {
                    const match = oldUrl.pathname.match(
                        /\/upload\/(?:v\d+\/)?(.+)\.[^/.]+$/
                    );

                    if (match) {
                        await cloudinary.uploader.destroy(match[1]);
                    }
                }
            } catch (deleteError) {
                console.error("Old profile image deletion error:", deleteError.message);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Profile picture uploaded successfully",
            profileImage: employee.profileImage,
            employee
        });

    } catch (error) {
        console.error("Upload profile image error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload profile picture"
        });
    }
};

// ==================================
// EMPLOYEE UPLOAD OWN PROFILE IMAGE
// ==================================

const uploadMyProfileImage = async (req, res) => {
    try {
        // Check uploaded file
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image"
            });
        }

        // Find logged-in user
        const User = require("../models/User");

        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(403).json({
                success: false,
                message: "Employee profile is not linked to your account"
            });
        }

        // Find employee linked to this user
        const employee = await Employee.findOne({
            _id: user.employeeId,
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        // Upload image to Cloudinary
        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "employee-payroll/profile-images",
                    resource_type: "image"
                },
                (error, result) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(result);
                    }
                }
            );

            stream.end(req.file.buffer);
        });

        const oldImage = employee.profileImage;

        // Save new image
        employee.profileImage = uploadResult.secure_url;

        await employee.save();

        // Delete previous Cloudinary image
        if (oldImage) {
            try {
                const oldUrl = new URL(oldImage);

                if (
                    oldUrl.hostname === "res.cloudinary.com" &&
                    oldUrl.pathname.includes(
                        "/employee-payroll/profile-images/"
                    )
                ) {
                    const match = oldUrl.pathname.match(
                        /\/upload\/(?:v\d+\/)?(.+)\.[^/.]+$/ 
                    );

                    if (match) {
                        await cloudinary.uploader.destroy(match[1]);
                    }
                }
            } catch (deleteError) {
                console.error(
                    "Old profile image deletion error:",
                    deleteError.message
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Profile picture uploaded successfully",
            profileImage: employee.profileImage,
            employee
        });

    } catch (error) {
        console.error("Upload my profile image error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload profile picture"
        });
    }
};
module.exports = {
    uploadProfileImage,
    uploadMyProfileImage
};
