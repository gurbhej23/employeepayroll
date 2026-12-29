
require("dotenv").config();

const cloudinary = require("./config/cloudinary");

async function testCloudinary() {
    try {
        const result = await cloudinary.uploader.upload(
            "https://res.cloudinary.com/demo/image/upload/sample.jpg",
            {
                folder: "employee-payroll/test",
                resource_type: "image"
            }
        );

        console.log("UPLOAD SUCCESS:", result.secure_url);

    } catch (error) {
        console.log("Error:", error);

        console.log(
            "Response headers:",
            error.response?.headers
        );

        console.log(
            "Cloudinary error header:",
            error.response?.headers?.["x-cld-error"]
        );

        console.log(
            "Response body:",
            error.response?.data
        );
    }
}

testCloudinary();
