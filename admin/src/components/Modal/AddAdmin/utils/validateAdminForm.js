/** Validate Add Event Admin form fields and return field-keyed error messages. */
export function validateAdminForm(formData) {
  const newErrors = {};

  if (!formData.name.trim()) {
    newErrors.name = "Event Admin name is required.";
  }

  if (!formData.email.trim()) {
    newErrors.email = "Gmail address is required.";
  } else if (!formData.email.endsWith("@gmail.com")) {
    newErrors.email = "Please enter a valid Gmail address.";
  }

  if (!formData.organization) {
    newErrors.organization = "Organization is required.";
  }

  return newErrors;
}
