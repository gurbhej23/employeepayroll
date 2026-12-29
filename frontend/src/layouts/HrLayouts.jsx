import { Outlet } from "react-router-dom"; 
import {
  Banknote, 
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Folder,
  Landmark,
  LayoutDashboard,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import Navbar from "../components/navbar/Navbar";

const menuItems = [
  { name: "Dashboard", path: "/hr/dashboard", icon: LayoutDashboard },
  { name: "Employees", path: "/hr/employees", icon: Users },
  { name: "Attendance", path: "/hr/attendance", icon: CalendarCheck },
  { name: "My Attendance", path: "/hr/my-attendance", icon: UserCheck },
  { name: "Leave Management", path: "/hr/leaves", icon: CalendarDays },
  { name: "Payroll", path: "/hr/payroll", icon: Banknote },
  { name: "Salary Structures", path: "/hr/salary", icon: Wallet },
  { name: "Documents", path: "/hr/documents", icon: Folder },
  { name: "Bank Details", path: "/hr/bank-details", icon: Landmark },
  { name: "Holiday Calendar", path: "/hr/holidays", icon: CalendarDays },
  { name: "Reports", path: "/hr/reports", icon: ChartNoAxesCombined },
];

const HrLayouts = () => { 

  return (
    <>
      <div className="flex min-h-screen bg-slate-50">
        {/* Sidebar */}
        <Navbar menuItems={menuItems} />
        {/* Main Section */}
        <div className="min-w-0 flex-1"> 

          {/* Page Content */}
          <main className="min-w-0 p-4 sm:p-6 xl:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default HrLayouts;
