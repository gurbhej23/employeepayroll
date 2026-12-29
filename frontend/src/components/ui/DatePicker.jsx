import DatePickerInput from "react-datepicker";
import { format, isValid, parse, parseISO } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, X } from "lucide-react";
import "react-datepicker/dist/react-datepicker.css";
import Select from "./Select";

const VALUE_FORMATS = {
  date: "yyyy-MM-dd",
  datetime: "yyyy-MM-dd'T'HH:mm",
  time: "HH:mm",
  month: "yyyy-MM",
};

const DISPLAY_FORMATS = {
  date: "dd MMM yyyy",
  datetime: "dd MMM yyyy, h:mm aa",
  time: "h:mm aa",
  month: "MMMM yyyy",
};

const makeIndiaWallClockNow = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return new Date(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
  );
};

const parsePickerValue = (value, kind) => {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;

  let parsed;
  if (kind === "date") {
    parsed = parseISO(value);
  } else if (kind === "month") {
    parsed = parse(`${value}-01`, "yyyy-MM-dd", makeIndiaWallClockNow());
  } else {
    parsed = parse(value, VALUE_FORMATS[kind], makeIndiaWallClockNow());
  }

  return isValid(parsed) ? parsed : null;
};

const toPickerValue = (date, kind) =>
  date && isValid(date) ? format(date, VALUE_FORMATS[kind]) : "";

const months = Array.from({ length: 12 }, (_, month) => ({
  value: month,
  label: format(new Date(2020, month, 1), "MMMM"),
}));

const years = Array.from({ length: 201 }, (_, index) => {
  const value = 1900 + index;
  return { value, label: String(value) };
});

function PickerHeader({
  date,
  decreaseMonth,
  increaseMonth,
  changeMonth,
  changeYear,
  prevMonthButtonDisabled,
  nextMonthButtonDisabled,
  selectDate,
  clearDate,
  todayDisabled,
  showCalendarControls = true,
}) {
  const currentYear = date.getFullYear();
  const yearOptions = years.some((year) => year.value === currentYear)
    ? years
    : [...years, { value: currentYear, label: String(currentYear) }].sort(
        (first, second) => first.value - second.value,
      );

  return (
    <div className="px-3 pb-2 pt-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Previous month"
          disabled={prevMonthButtonDisabled}
          onClick={decreaseMonth}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={17} />
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
          <Select
            ariaLabel="Select month"
            value={date.getMonth()}
            onChange={(month) => changeMonth(Number(month))}
            options={months}
            searchable={false}
            size="compact"
            buttonWidth="7rem"
            buttonClassName="border-transparent bg-slate-50 px-2.5 font-semibold text-slate-700 hover:border-slate-200"
            optionsClassName="min-w-36"
          />
          <Select
            ariaLabel="Select year"
            value={currentYear}
            onChange={(year) => changeYear(Number(year))}
            options={yearOptions}
            searchable={false}
            size="compact"
            buttonWidth="5.25rem"
            buttonClassName="border-transparent bg-slate-50 px-2.5 font-semibold text-slate-700 hover:border-slate-200"
            optionsClassName="min-w-28"
          />
        </div>

        <button
          type="button"
          aria-label="Next month"
          disabled={nextMonthButtonDisabled}
          onClick={increaseMonth}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={17} />
        </button>
      </div>

      {showCalendarControls && (
        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
          <button
            type="button"
            disabled={todayDisabled}
            onClick={selectDate}
            className="rounded-md px-2 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Today
          </button>
          <button
            type="button"
            onClick={clearDate}
            className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

function Picker({
  kind,
  value,
  onChange,
  min,
  max,
  disabled = false,
  required = false,
  id,
  name,
  placeholder,
  ariaLabel,
  className = "",
  inputClassName = "",
  readOnly = false,
  ...pickerProps
}) {
  const selected = parsePickerValue(value, kind);
  const minDate = parsePickerValue(min, kind);
  const maxDate = parsePickerValue(max, kind);
  const icon = kind === "time" ? <Clock3 size={17} /> : <CalendarDays size={17} />;
  const todayValue = toPickerValue(makeIndiaWallClockNow(), kind);
  const minimumValue = minDate ? toPickerValue(minDate, kind) : "";
  const maximumValue = maxDate ? toPickerValue(maxDate, kind) : "";
  const todayDisabled = Boolean(
    (minimumValue && todayValue < minimumValue) ||
    (maximumValue && todayValue > maximumValue),
  );

  const handleChange = (date) => {
    onChange?.(toPickerValue(date, kind));
  };

  const selectToday = () => handleChange(makeIndiaWallClockNow());
  const clearValue = (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    handleChange(null);
  };

  return (
    <div className={`relative min-w-0 ${className}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 z-[1] -translate-y-1/2 text-slate-400"
      >
        {icon}
      </span>
      <DatePickerInput
        selected={selected}
        onChange={handleChange}
        minDate={minDate}
        maxDate={maxDate}
        disabled={disabled}
        required={required}
        readOnly={readOnly}
        id={id}
        name={name}
        placeholderText={placeholder ?? "Choose a date"}
        aria-label={ariaLabel}
        dateFormat={DISPLAY_FORMATS[kind]}
        showMonthYearPicker={kind === "month"}
        showTimeSelect={kind === "datetime" || kind === "time"}
        showTimeSelectOnly={kind === "time"}
        timeIntervals={15}
        timeFormat="h:mm aa"
        timeCaption="Time"
        showPopperArrow={false}
        portalId="payrollpro-picker-portal"
        popperClassName="payroll-datepicker-popper"
        calendarClassName="payroll-datepicker-calendar"
        wrapperClassName="block w-full"
        className={`h-11 w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${inputClassName}`}
        renderCustomHeader={(headerProps) => (
          <PickerHeader
            {...headerProps}
            selectDate={selectToday}
            clearDate={clearValue}
            todayDisabled={todayDisabled}
          />
        )}
        {...pickerProps}
      />
      {value && !disabled && !readOnly && (
        <button
          type="button"
          aria-label={`Clear ${ariaLabel ?? "date"}`}
          title="Clear"
          onClick={clearValue}
          className="absolute right-2 top-1/2 z-[2] flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function DatePicker(props) {
  return <Picker kind="date" {...props} />;
}

export function DateTimePicker(props) {
  return (
    <Picker
      kind="datetime"
      {...props}
      placeholder={props.placeholder ?? "Choose date and time"}
    />
  );
}

export function TimePicker(props) {
  return <Picker kind="time" {...props} placeholder={props.placeholder ?? "Choose time"} />;
}

export function MonthPicker(props) {
  return <Picker kind="month" {...props} placeholder={props.placeholder ?? "Choose month"} />;
}

export default DatePicker;
