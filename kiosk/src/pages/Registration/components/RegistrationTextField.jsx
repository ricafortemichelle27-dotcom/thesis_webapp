/**
 * Reusable text/email input field for kiosk student registration.
 */
export default function RegistrationTextField({
    id,
    name,
    type = "text",
    iconClass,
    label,
    optionalLabel = "",
    placeholder,
    autoComplete = "off",
    value,
    required = false,
    onChange,
}) {
    return (
        <div className="registration-field">
            <label htmlFor={id || name}>
                <i className={iconClass} />
                <span>{label}</span>
                {optionalLabel && (
                    <em className="registration-optional-tag">{optionalLabel}</em>
                )}
            </label>

            <input
                id={id || name}
                name={name}
                type={type}
                value={value}
                placeholder={placeholder}
                autoComplete={autoComplete}
                onChange={onChange}
                required={required}
            />
        </div>
    );
}
