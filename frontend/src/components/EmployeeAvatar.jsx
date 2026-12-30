import { useState } from "react";

const getEmployeeName = (employee) => {
  const personalInfo = employee?.personalInfo || {};
  return (
    [personalInfo.firstName, personalInfo.middleName, personalInfo.lastName]
      .filter(Boolean)
      .join(" ") ||
    employee?.fullName ||
    personalInfo.workEmail ||
    "Employee"
  );
};

const getInitials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "E";

export default function EmployeeAvatar({
  employee,
  name,
  title,
  className = "h-10 w-10 rounded-full",
  fallbackClassName = "bg-indigo-100 text-indigo-700",
}) {
  const profileImage = employee?.profileImage;
  const displayName = name || getEmployeeName(employee);
  const [failedProfileImage, setFailedProfileImage] = useState(null);
  const imageUnavailable = Boolean(
    profileImage && failedProfileImage === profileImage,
  );

  return (
    <span
      aria-hidden="true"
      title={title}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden font-bold ${fallbackClassName} ${className}`}
    >
      {profileImage && !imageUnavailable ? (
        <img
          src={profileImage}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailedProfileImage(profileImage)}
        />
      ) : (
        <span>{getInitials(displayName)}</span>
      )}
    </span>
  );
}
