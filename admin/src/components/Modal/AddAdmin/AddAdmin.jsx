import { useState } from "react";
import { organizations } from "./data/organizations.js";
import { validateAdminForm } from "./utils/validateAdminForm.js";
import "./AddAdmin.css";

export { organizations };

function AddAdmin({ onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    organization: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateAdminForm(formData);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (onSubmit) {
      onSubmit(formData);
    }
  };

  return (
    <div className="add-admin-overlay" role="dialog" aria-modal="true">
      <div className="add-admin-modal">
        <div className="add-admin-header">
          <div>
            <h2>Add Event Admin</h2>
            <p>Create a new event administrator account</p>
          </div>

          <button type="button" className="add-admin-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form className="add-admin-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">
              Event Admin Name
              <span>*</span>
            </label>

            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter event admin name"
              value={formData.name}
              onChange={handleChange}
            />

            {errors.name && <small className="form-error">{errors.name}</small>}
          </div>

          <div className="form-group">
            <label htmlFor="email">
              Gmail Address
              <span>*</span>
            </label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="example@gmail.com"
              value={formData.email}
              onChange={handleChange}
            />

            {errors.email && <small className="form-error">{errors.email}</small>}
          </div>

          <div className="form-group">
            <label htmlFor="organization">
              Organization
              <span>*</span>
            </label>

            <select
              id="organization"
              name="organization"
              value={formData.organization}
              onChange={handleChange}
            >
              <option value="">Select Organization</option>

              {organizations.map((organization) => (
                <option key={organization} value={organization}>
                  {organization}
                </option>
              ))}
            </select>

            {errors.organization && (
              <small className="form-error">{errors.organization}</small>
            )}
          </div>

          <div className="add-admin-actions">
            <button type="button" className="cancel-admin-button" onClick={onClose}>
              Cancel
            </button>

            <button type="submit" className="save-admin-button">
              Add Event Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddAdmin;
