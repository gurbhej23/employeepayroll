require('dotenv').config();
const express = require('express')
const cors = require("cors")

const userRouter = require("./routes/userRoutes")
const protectedRoutes = require("./routes/roleRoutes");
const employeeRouter = require("./routes/employeeRoutes");
const attendanceRouter = require("./routes/attendanceRoutes");
const leaveRouter = require("./routes/leaveRoutes")
const salaryStructureRouter = require("./routes/salaryStructureRoutes");
const holidayRouter = require("./routes/holidayRoutes");
const companySettingsRouter = require("./routes/companySettingsRoutes");
const payrollRouter = require("./routes/payrollRoutes");
const authRoutes = require("./routes/authRoutes")
const employeeBankDetailsRoutes = require("./routes/employeeBankDetailsRoutes");
const employeeDocumentRoutes = require("./routes/employeeDocumentRoutes");
const reportRoutes = require("./routes/reportRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");


const connectDb = require("./config/db")
const { startAttendanceFinalizer } = require("./services/attendanceFinalizer");
const app = express()

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); 

app.use("/api/departments", departmentRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api", userRouter);
app.use("/api", protectedRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", employeeRouter);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api", attendanceRouter);
app.use("/api", leaveRouter)
app.use("/api", salaryStructureRouter);
app.use("/api", holidayRouter);
app.use("/api", companySettingsRouter);
app.use("/api", payrollRouter);
app.use("/api", employeeBankDetailsRoutes);
app.use("/api", employeeDocumentRoutes);

app.use("/api/reports", reportRoutes);
require("dotenv").config();


const startServer = async () => {
    try {
        await connectDb();
        startAttendanceFinalizer();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
