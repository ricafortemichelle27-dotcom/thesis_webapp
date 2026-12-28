/** Parse and validate a positive numeric Event Admin route ID parameter. */
export function parseAdminId(rawId) {
    const numericId = Number(rawId);
    return Number.isInteger(numericId) && numericId > 0 ? numericId : null;
}

/** Validate and normalize required Event Admin fields (`fullname`, `email`, `organization`). */
export function validateEventAdminFields({ fullname, email, organization }) {
    const normalizedFullname = typeof fullname === "string" ? fullname.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const normalizedOrganization = typeof organization === "string" ? organization.trim() : "";

    if (!normalizedFullname || !normalizedEmail || !normalizedOrganization) {
        return { error: "Full name, email, and organization are required." };
    }

    if (!/^[^\s@]+@gmail\.com$/i.test(normalizedEmail)) {
        return { error: "Please provide a valid Gmail address." };
    }

    return {
        data: {
            fullname: normalizedFullname,
            email: normalizedEmail,
            organization: normalizedOrganization,
        },
    };
}
