import { getDropdownText } from "../utils/eventFormUtils.js";

/** Multi-select checkbox dropdown field used for Major/Program and Year Level selection. */
function CheckboxDropdown({
    name,
    label,
    options,
    selected,
    onToggle,
    placeholder,
    disabled,
    required,
    allOptionLabel,
    isOpen,
    onToggleOpen,
}) {
    return (
        <div className="form-group">
            <label htmlFor={name}>
                {label}
                {required && <span> *</span>}
            </label>

            <div className={`checkbox-dropdown-wrapper ${isOpen ? "open" : ""}`}>
                <button
                    type="button"
                    className="checkbox-dropdown-trigger"
                    onClick={() => !disabled && onToggleOpen(name)}
                    disabled={disabled}
                >
                    <span className="checkbox-dropdown-text">
                        {getDropdownText(selected, placeholder, allOptionLabel)}
                    </span>
                </button>

                {isOpen && !disabled && (
                    <div className="checkbox-dropdown-menu">
                        <div className="checkbox-dropdown-list">
                            {options.map((option) => (
                                <label
                                    key={`${name}-${option}`}
                                    className="checkbox-option-row"
                                >
                                    <span>{option}</span>
                                    <input
                                        type="checkbox"
                                        checked={selected.includes(option)}
                                        onChange={() => onToggle(option)}
                                    />
                                </label>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default CheckboxDropdown;
