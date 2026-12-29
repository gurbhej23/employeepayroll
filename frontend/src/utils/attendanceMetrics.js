export const getAttendanceMetrics = (record) => {
  const savedMetrics = {
    workingHours: Number(record?.workingHours) || 0,
    overtimeHours: Number(record?.overtimeHours) || 0,
  };

  if (Number(record?.workingMinutes) > 0 || Number(record?.workingHours) > 0) {
    return savedMetrics;
  }

  if (!record?.checkIn || !record?.checkOut) return savedMetrics;

  const checkInTime = new Date(record.checkIn).getTime();
  const checkOutTime = new Date(record.checkOut).getTime();

  if (
    Number.isNaN(checkInTime) ||
    Number.isNaN(checkOutTime) ||
    checkOutTime <= checkInTime
  ) {
    return savedMetrics;
  }

  const totalMinutes = Math.floor((checkOutTime - checkInTime) / 60000);

  return {
    workingHours: Number((totalMinutes / 60).toFixed(2)),
    overtimeHours:
      Number(record?.overtimeHours) ||
      Number((Math.max(0, totalMinutes - 540) / 60).toFixed(2)),
  };
};
