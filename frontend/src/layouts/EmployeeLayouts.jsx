import { Outlet } from "react-router-dom"; 
import Navbar from "../components/navbar/Navbar";

import { 
  CalendarCheck,
  CalendarDays,
  FileText,
  Folder,
  LayoutDashboard,
  UserRound,
  Wallet,
  Landmark,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/employee/dashboard", icon: LayoutDashboard },
  { name: "My Profile", path: "/employee/profile", icon: UserRound },
  { name: "My Attendance", path: "/employee/attendance", icon: CalendarCheck },
  { name: "My Leaves", path: "/employee/leaves", icon: CalendarDays },
  { name: "My Salary", path: "/employee/salary", icon: Wallet },
  { name: "My Payslips", path: "/employee/payslips", icon: FileText },
  { name: "My Documents", path: "/employee/documents", icon: Folder },
  { name: "My Bank Details", path: "/employee/bank-details", icon: Landmark },
  { name: "Holiday Calendar", path: "/employee/holidays", icon: CalendarDays },
];

const EmployeeLayouts = () => { 

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <Navbar menuItems={menuItems} />

      {/* Main Section */}
      <div className="min-w-0 flex-1"> 

        <main className="min-w-0 p-4 sm:p-6 xl:p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default EmployeeLayouts;
