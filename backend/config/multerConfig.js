
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Upload directory
const uploadDirectory = path.join(
    __dirname,
    "../uploads/employee-documents"
);

// Create directory automatically if it doesn't exist
if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const uniqueName =
            Date.now() +
            "-" +
            crypto.randomBytes(8).toString("hex") +
            extension;

        cb(null, uniqueName);
    }
});

// Allow only PDF, JPG, JPEG and PNG
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new Error("Only PDF, JPG, JPEG and PNG files are allowed"),
            false
        );
    }
};

// Configure Multer
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB
    }
});

module.exports = upload;
