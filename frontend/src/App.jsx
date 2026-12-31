import { Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import PasswordRecovery from "./pages/PasswordRecovery";

import AdminDashboard from "./dashboard/AdminDashboard";
import HrDashboard from "./dashboard/HrDashboard";
import EmployeeDashboard from "./dashboard/EmployeeDashboard";

import ProtectedRoute from "./routes/ProtectedRoutes";

import AdminLayout from "./layouts/AdminLayouts";
import HrLayouts from "./layouts/HrLayouts";
import EmployeeLayouts from "./layouts/EmployeeLayouts";

import Employee from "./pages/Employee";
import EmployeeApproval from "./dashboard/EmployeeApproval";

import Attendance from "./pages/admin/Attendance";
import LeaveManagement from "./pages/admin/LeaveManagement";
import BankDetails from "./pages/admin/BankDetails";
import EmployeeDocuments from "./pages/admin/EmployeeDocuments";
import Holidays from "./pages/admin/Holidays";
import Reports from "./pages/admin/Reports";
import Departments from "./pages/admin/Departments";
import Payroll from "./pages/admin/Payroll";
import SalaryStructure from "./pages/admin/SalaryStructure";
import Settings from "./pages/admin/Settings";

import EmployeeProfile from "./pages/employees/EmployeeProfile";
import MyAttendance from "./pages/employees/MyAttendance";
import MyLeaves from "./pages/employees/MyLeaves";
import MySalary from "./pages/employees/MySalary";
import MyPayslips from "./pages/employees/MyPayslips";
import MyDocuments from "./pages/employees/MyDOcument";
import MyBankDetails from "./pages/employees/MyBankDetails";
import MyHolidays from "./pages/employees/MyHolidays";

function App() {
  return (
    <Routes>
      {/* Common Login */}
      <Route path="/" element={<Login />} />
      <Route path="/forgot-password" element={<PasswordRecovery />} />
      <Route path="/reset-password/:token" element={<PasswordRecovery />} />

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="employees" element={<Employee />} />
          <Route path="approvals" element={<EmployeeApproval />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="leaves" element={<LeaveManagement />} />
          <Route path="bank-details" element={<BankDetails />} />
          <Route path="documents" element={<EmployeeDocuments />} />
          <Route path="holidays" element={<Holidays />} />
          <Route path="reports" element={<Reports />} />
          <Route path="departments" element={<Departments />} />
          <Route path="payroll" element={<Payroll />} />
          <Route path="salary" element={<SalaryStructure />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      {/* HR Routes */}
      <Route element={<ProtectedRoute allowedRoles={["HR"]} />}>
        <Route path="/hr" element={<HrLayouts />}>
          <Route path="dashboard" element={<HrDashboard />} />
          <Route path="employees" element={<Employee />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="my-attendance" element={<MyAttendance />} />
          <Route path="leaves" element={<LeaveManagement />} />
          <Route path="payroll" element={<Payroll />} />
          <Route path="salary" element={<SalaryStructure />} />
          <Route path="documents" element={<EmployeeDocuments />} />
          <Route path="bank-details" element={<BankDetails />} />
          <Route path="holidays" element={<Holidays />} />
          <Route path="reports" element={<Reports />} />
        </Route>
      </Route>

      {/* Employee Routes */}
      <Route element={<ProtectedRoute allowedRoles={["EMPLOYEE"]} />}>
        <Route path="/employee" element={<EmployeeLayouts />}>
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="profile" element={<EmployeeProfile />} />
          <Route path="attendance" element={<MyAttendance />} />
          <Route path="leaves" element={<MyLeaves />} />
          <Route path="salary" element={<MySalary />} />
          <Route path="payslips" element={<MyPayslips />} />
          <Route path="documents" element={<MyDocuments />} />
          <Route path="bank-details" element={<MyBankDetails />} />
          <Route path="holidays" element={<MyHolidays />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
