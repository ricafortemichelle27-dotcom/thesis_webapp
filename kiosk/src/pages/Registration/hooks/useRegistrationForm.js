import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { buildStudentProfileFromForm } from "../../../utils/api.js";
import {
    YEAR_LEVEL_OPTIONS,
    getProgramsForDepartment,
    isFirstYearOnlyProgram,
} from "../data/registrationOptions.js";

const INITIAL_FORM_DATA = {
    lastName: "",
    firstName: "",
    middleName: "",
    suffix: "",
    studentNumber: "",
    email: "",
    department: "",
    program: "",
    yearLevel: "",
};

/**
 * Manages structured student registration fields, cascading Department -> Major/Program
 * filtering, outside-click dropdown dismissal, RA 10173 privacy consent, and navigation.
 */
export function useRegistrationForm() {
    const navigate = useNavigate();
    const formRef = useRef(null);

    const [formData, setFormData] = useState({ ...INITIAL_FORM_DATA });
    const [privacyOpen, setPrivacyOpen] = useState(false);

    const [departmentDropdownOpen, setDepartmentDropdownOpen] = useState(false);
    const [programDropdownOpen, setProgramDropdownOpen] = useState(false);
    const [yearDropdownOpen, setYearDropdownOpen] = useState(false);

    const availablePrograms = getProgramsForDepartment(formData.department);
    const isFirstYearOnly = isFirstYearOnlyProgram(
        formData.department,
        formData.program
    );
    const availableYearLevels = isFirstYearOnly
        ? ["1st Year"]
        : YEAR_LEVEL_OPTIONS;

    const closeAllDropdowns = () => {
        setDepartmentDropdownOpen(false);
        setProgramDropdownOpen(false);
        setYearDropdownOpen(false);
    };

    useEffect(() => {
        const handlePointerDown = (event) => {
            if (formRef.current && !formRef.current.contains(event.target)) {
                setDepartmentDropdownOpen(false);
                setProgramDropdownOpen(false);
                setYearDropdownOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, []);

    const handleInputChange = (event) => {
        const { name, value } = event.target;
        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    };

    const selectDepartment = (department) => {
        setFormData((previousData) => ({
            ...previousData,
            department,
            program:
                previousData.department === department ? previousData.program : "",
            yearLevel:
                previousData.department === department ? previousData.yearLevel : "",
        }));
        setDepartmentDropdownOpen(false);
        setYearDropdownOpen(false);
        setProgramDropdownOpen(true);
    };

    const toggleDepartmentDropdown = () => {
        setDepartmentDropdownOpen((previousState) => !previousState);
        setProgramDropdownOpen(false);
        setYearDropdownOpen(false);
    };

    const selectProgram = (program) => {
        const lockFirstYear = isFirstYearOnlyProgram(formData.department, program);
        setFormData((previousData) => ({
            ...previousData,
            program,
            yearLevel: lockFirstYear ? "1st Year" : previousData.yearLevel,
        }));
        setProgramDropdownOpen(false);
    };

    const toggleProgramDropdown = () => {
        if (!formData.department) {
            setProgramDropdownOpen(false);
            setYearDropdownOpen(false);
            setDepartmentDropdownOpen(true);
            return;
        }
        setProgramDropdownOpen((previousState) => !previousState);
        setDepartmentDropdownOpen(false);
        setYearDropdownOpen(false);
    };

    const selectYearLevel = (yearLevel) => {
        setFormData((previousData) => ({
            ...previousData,
            yearLevel,
        }));
        setYearDropdownOpen(false);
    };

    const toggleYearDropdown = () => {
        setYearDropdownOpen((previousState) => !previousState);
        setDepartmentDropdownOpen(false);
        setProgramDropdownOpen(false);
    };

    const handleBack = () => {
        closeAllDropdowns();
        navigate("/");
    };

    const declinePrivacy = () => {
        setPrivacyOpen(false);
        closeAllDropdowns();
        setFormData({ ...INITIAL_FORM_DATA });
    };

    const acceptPrivacy = () => {
        const profile = buildStudentProfileFromForm(formData);
        setPrivacyOpen(false);
        navigate("/fingerprint-scan", {
            state: {
                registrationData: formData,
                studentProfile: profile,
            },
        });
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        closeAllDropdowns();

        if (!formData.lastName.trim()) {
            alert("Please enter your Last Name.");
            return;
        }

        if (!formData.firstName.trim()) {
            alert("Please enter your First Name.");
            return;
        }

        if (!formData.studentNumber.trim()) {
            alert("Please enter your Student ID.");
            return;
        }

        if (!formData.email.trim()) {
            alert("Please enter your Email Address.");
            return;
        }

        if (!formData.department) {
            alert("Please select your Department.");
            setDepartmentDropdownOpen(true);
            return;
        }

        if (!formData.program) {
            alert("Please select your Major / Program.");
            setProgramDropdownOpen(true);
            return;
        }

        if (!formData.yearLevel) {
            alert("Please select your Year Level.");
            setYearDropdownOpen(true);
            return;
        }

        const profile = buildStudentProfileFromForm(formData);
        if (!profile.firstname || !profile.lastname) {
            alert("Please enter both your first and last name.");
            return;
        }

        setPrivacyOpen(true);
    };

    return {
        formRef,
        formData,
        availablePrograms,
        availableYearLevels,
        departmentDropdownOpen,
        programDropdownOpen,
        yearDropdownOpen,
        privacyOpen,
        handleInputChange,
        selectDepartment,
        toggleDepartmentDropdown,
        selectProgram,
        toggleProgramDropdown,
        selectYearLevel,
        toggleYearDropdown,
        handleBack,
        declinePrivacy,
        acceptPrivacy,
        handleSubmit,
    };
}
