/**
 * Reusable custom select dropdown supporting cascading department/program/year selection.
 */
export function SelectorDropdownField({
    iconClass,
    label,
    placeholder,
    ariaLabel,
    value,
    options,
    isOpen,
    disabled = false,
    emptyMessage = "No options available.",
    menuAlign = "left",
    onToggleOpen,
    onSelect,
}) {
    return (
        <div
            className={`registration-field custom-dropdown-field${
                isOpen ? " is-open" : ""
            }`}
        >
            <label>
                <i className={iconClass} />
                <span>{label}</span>
            </label>

            <div className="custom-dropdown">
                <button
                    type="button"
                    className={`custom-dropdown-control custom-dropdown-selector ${
                        value ? "has-value" : ""
                    }`}
                    aria-label={ariaLabel}
                    aria-expanded={isOpen}
                    disabled={disabled}
                    onClick={onToggleOpen}
                >
                    <span>{value || placeholder}</span>
                    <i
                        className={
                            isOpen
                                ? "fa-solid fa-chevron-up"
                                : "fa-solid fa-chevron-down"
                        }
                    />
                </button>

                {isOpen && !disabled && (
                    <div
                        className={`custom-dropdown-menu${
                            menuAlign === "right" ? " align-right" : ""
                        }`}
                    >
                        {options.length > 0 ? (
                            options.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    className={`custom-dropdown-option ${
                                        value === option ? "selected" : ""
                                    }`}
                                    onClick={() => onSelect(option)}
                                >
                                    {option}
                                </button>
                            ))
                        ) : (
                            <div className="custom-dropdown-empty">{emptyMessage}</div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
