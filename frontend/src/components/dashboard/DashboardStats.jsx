import {
  Users,
  UserCheck,
  Clock,
  Wallet,
  CalendarCheck,
  CalendarX,
  FileClock,
  CircleDollarSign,
} from "lucide-react";

import DashboardCard from "./DashboardCard";

const DashboardStats = ({ show }) => {
  const formatCurrency = (amount) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div className="space-y-4">
      {/* STATISTICS GRID */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Employees"
          value={show.totalEmployees}
          description="Total registered employees"
          icon={Users}
          color="blue"
        />

        <DashboardCard
          title="Active Employees"
          value={show.activeEmployee}
          description="Currently active employees"
          icon={UserCheck}
          color="green"
        />

        <DashboardCard
          title="Pending Employees"
          value={show.pendingEmployee}
          description="Awaiting admin approval"
          icon={Clock}
          color="amber"
        />

        <DashboardCard
          title="Monthly Payroll"
          value={formatCurrency(show.monthlyPayroll)}
          description="Total payroll for current month"
          icon={Wallet}
          color="purple"
        />

        <DashboardCard
          title="Present Today"
          value={show.attendanceEmployee}
          description="Employees marked present today"
          icon={CalendarCheck}
          color="cyan"
        />

        <DashboardCard
          title="On Leave Today"
          value={show.leaveEmployee}
          description="Currently on approved leave"
          icon={CalendarX}
          color="red"
        />

        <DashboardCard
          title="Pending Leave Requests"
          value={show.pendingLeave}
          description="Awaiting HR/Admin decision"
          icon={FileClock}
          color="violet"
        />

        <DashboardCard
          title="Payroll Pending"
          value={show.payrollPending}
          description="Awaiting payroll approval"
          icon={CircleDollarSign}
          color="red"
        />
      </div>
    </div>
  );
};

export default DashboardStats;
