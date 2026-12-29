import { useMemo, useState } from "react";
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { Check, ChevronDown, Search } from "lucide-react";

const normalizeOption = (option) => {
  if (option && typeof option === "object") {
    return {
      value: option.value,
      label: option.label ?? String(option.value ?? ""),
      disabled: Boolean(option.disabled),
      searchText: option.searchText ?? String(option.label ?? option.value ?? ""),
    };
  }

  return {
    value: option,
    label: String(option ?? ""),
    disabled: false,
    searchText: String(option ?? ""),
  };
};

export function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  id,
  name,
  required = false,
  disabled = false,
  searchable,
  searchPlaceholder = "Search options...",
  className = "",
  buttonClassName = "",
  size = "default",
  buttonWidth,
  optionsClassName = "",
}) {
  const [query, setQuery] = useState("");
  const normalizedOptions = useMemo(() => options.map(normalizeOption), [options]);
  const shouldSearch = searchable ?? normalizedOptions.length > 7;
  const selectedValue = value ?? "";
  const selectedOption = normalizedOptions.find(
    (option) => option.value === selectedValue,
  );
  const filteredOptions = shouldSearch
    ? normalizedOptions.filter((option) =>
        option.searchText.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : normalizedOptions;
  const buttonSizeClass =
    size === "compact"
      ? "h-8 text-xs"
      : size === "small"
        ? "h-9 text-sm"
        : "h-11 text-sm";

  return (
    <Listbox
      value={selectedValue}
      onChange={(nextValue) => {
        onChange?.(nextValue);
        setQuery("");
      }}
      disabled={disabled}
      name={name}
      required={required}
    >
      <div className={`relative min-w-0 ${className}`}>
        <ListboxButton
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          style={buttonWidth ? { width: buttonWidth } : undefined}
          className={`group flex ${buttonSizeClass} ${buttonWidth ? "" : "w-full"} min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-slate-700 shadow-sm outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${buttonClassName}`}
        >
          <span className={`min-w-0 truncate ${selectedOption ? "" : "text-slate-400"}`}>
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronDown
            aria-hidden="true"
            size={17}
            className="shrink-0 text-slate-400 transition-transform duration-150 group-data-[open]:rotate-180"
          />
        </ListboxButton>

        <ListboxOptions
          anchor={{ to: "bottom start", gap: 6, padding: 12 }}
          transition
          className={`z-[10000] max-h-[min(22rem,55vh)] w-[var(--button-width)] max-w-[calc(100vw_-_1.5rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl outline-none transition duration-200 ease-out origin-top data-[anchor^=top]:origin-bottom data-closed:translate-y-1 data-closed:scale-[0.98] data-closed:opacity-0 ${optionsClassName}`}
        >
          {shouldSearch && (
            <div className="sticky top-0 z-10 bg-white p-1 pb-2">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => event.stopPropagation()}
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          )}

          {filteredOptions.length ? (
            filteredOptions.map((option, index) => (
              <ListboxOption
                key={`${typeof option.value}-${String(option.value)}-${index}`}
                value={option.value}
                disabled={option.disabled}
                className="group flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none transition data-focus:bg-indigo-50 data-focus:text-indigo-800 data-selected:bg-indigo-50 data-selected:text-indigo-800 data-disabled:cursor-not-allowed data-disabled:opacity-50"
              >
                {({ selected }) => (
                  <>
                    <span className="min-w-0 truncate">{option.label}</span>
                    {selected && <Check size={16} className="shrink-0 text-indigo-600" />}
                  </>
                )}
              </ListboxOption>
            ))
          ) : (
            <p className="px-3 py-5 text-center text-sm text-slate-500">
              No matching options
            </p>
          )}
        </ListboxOptions>
      </div>
    </Listbox>
  );
}

export default Select;
