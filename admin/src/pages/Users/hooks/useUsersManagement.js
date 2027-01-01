import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { apiUrl } from "../../../utils/api.js";
import {
  fetchCachedJson,
  getCachedJson,
  invalidateCacheTopics,
} from "../../../utils/apiCache.js";
import { createCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";
import {
  filterEventAdmins,
  filterStudents,
  getStudentStatusCounts,
  normalizeStudentRow,
} from "../utils/userMappers.js";

/**
 * Manages Students and Event Admins CRUD, modal state, filtering, and SSE live updates.
 */
export function useUsersManagement() {
  const location = useLocation();
  const [userType, setUserType] = useState("Students");
  const [studentStatus, setStudentStatus] = useState("Pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showAddAdmin, setShowAddAdmin] = useState(false);

  const [students, setStudents] = useState(() => {
    const cached = getCachedJson(apiUrl("/api/students"));
    const rawStudents = Array.isArray(cached?.students) ? cached.students : [];
    return rawStudents.map(normalizeStudentRow);
  });
  const [isLoadingStudents, setIsLoadingStudents] = useState(
    () => getCachedJson(apiUrl("/api/students")) === null
  );
  const [studentsError, setStudentsError] = useState("");
  const [viewingStudent, setViewingStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [studentForm, setStudentForm] = useState({
    studentId: "",
    lastName: "",
    firstName: "",
    middleName: "",
    suffix: "",
    email: "",
    department: "",
    major: "",
    yearLevel: "",
    status: "pending",
  });

  const [eventAdmins, setEventAdmins] = useState(() => {
    const cached = getCachedJson(apiUrl("/api/users/event-admins"));
    return Array.isArray(cached?.eventAdmins) ? cached.eventAdmins : [];
  });
  const [isLoadingEventAdmins, setIsLoadingEventAdmins] = useState(false);
  const [eventAdminError, setEventAdminError] = useState("");
  const [viewingAdmin, setViewingAdmin] = useState(null);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [adminForm, setAdminForm] = useState({
    fullname: "",
    email: "",
    organization: "",
  });
  const [assigningAdmin, setAssigningAdmin] = useState(null);
  const [allEvents, setAllEvents] = useState([]);
  const [selectedEventIds, setSelectedEventIds] = useState([]);
  const [modalError, setModalError] = useState("");
  const [highlightedStudentIds, setHighlightedStudentIds] = useState(() => new Set());
  const lastHighlightNonceRef = useRef(null);
  const highlightClearTimerRef = useRef(null);
  const scrolledHighlightNonceRef = useRef(null);

  useEffect(() => {
    return () => {
      if (highlightClearTimerRef.current) {
        clearTimeout(highlightClearTimerRef.current);
      }
    };
  }, []);

  const userTypeRef = useRef(userType);
  userTypeRef.current = userType;
  const viewingAdminRef = useRef(viewingAdmin);
  viewingAdminRef.current = viewingAdmin;
  const assigningAdminRef = useRef(assigningAdmin);
  assigningAdminRef.current = assigningAdmin;

  const fetchStudents = useMemo(
    () =>
      createCoalescedTask(async ({ silent = false } = {}) => {
        if (!silent && getCachedJson(apiUrl("/api/students")) === null) {
          setIsLoadingStudents(true);
          setStudentsError("");
        }

        try {
          const data = await fetchCachedJson(apiUrl("/api/students"), {
            topics: ["students"],
            force: silent,
          });

          const rawStudents = Array.isArray(data.students) ? data.students : [];
          const normalized = rawStudents.map(normalizeStudentRow);
          setStudentsError("");
          setStudents(normalized);
          setViewingStudent((prev) =>
            prev ? normalized.find((item) => Number(item.id) === Number(prev.id)) || null : null
          );
        } catch (error) {
          console.error("Fetch students error:", error);
          if (!silent) {
            setStudents([]);
            setStudentsError("Unable to load students. Please check the backend server.");
          }
        } finally {
          if (!silent) {
            setIsLoadingStudents(false);
          }
        }
      }),
    []
  );

  useEffect(() => {
    void fetchStudents({ silent: false });
  }, [fetchStudents]);

  const fetchEventAdmins = useMemo(
    () =>
      createCoalescedTask(async ({ silent = false } = {}) => {
        if (!silent && getCachedJson(apiUrl("/api/users/event-admins")) === null) {
          setIsLoadingEventAdmins(true);
          setEventAdminError("");
        }

        try {
          const data = await fetchCachedJson(apiUrl("/api/users/event-admins"), {
            topics: ["users", "events"],
            force: silent,
          });

          const admins = Array.isArray(data.eventAdmins) ? data.eventAdmins : [];
          setEventAdminError("");
          setEventAdmins(admins);
          setViewingAdmin((prev) =>
            prev ? admins.find((item) => Number(item.id) === Number(prev.id)) || null : null
          );
          setAssigningAdmin((prev) =>
            prev ? admins.find((item) => Number(item.id) === Number(prev.id)) || null : null
          );
        } catch (error) {
          console.error("Fetch Event Admins error:", error);
          if (!silent) {
            setEventAdminError(
              "Unable to load Event Admins. Please check the backend server."
            );
          }
        } finally {
          if (!silent) {
            setIsLoadingEventAdmins(false);
          }
        }
      }),
    []
  );

  const refreshAssignableEventsSilently = useMemo(
    () =>
      createCoalescedTask(async () => {
        if (!assigningAdminRef.current) return;

        try {
          const response = await fetch(apiUrl("/api/events"));
          const data = await response.json();
          if (!response.ok) return;

          const eventsList = Array.isArray(data.events) ? data.events : [];
          const validIds = new Set(eventsList.map((ev) => ev.id));
          setAllEvents(eventsList);
          setSelectedEventIds((prev) => prev.filter((id) => validIds.has(id)));
        } catch (error) {
          console.error("Failed to refresh assignable events:", error);
        }
      }),
    []
  );

  useEffect(() => {
    if (userType !== "Event Admins") return;
    void fetchEventAdmins({ silent: false });
  }, [fetchEventAdmins, userType]);

  const handleUsersLiveUpdate = useCallback(
    (payload) => {
      const topic = payload?.topic;
      if (topic === "students" || topic === "*") {
        void fetchStudents({ silent: true });
      }

      if (topic === "users" || topic === "events" || topic === "*") {
        if (
          userTypeRef.current === "Event Admins" ||
          viewingAdminRef.current ||
          assigningAdminRef.current ||
          topic === "users"
        ) {
          void fetchEventAdmins({ silent: true });
        }

        if (assigningAdminRef.current && (topic === "events" || topic === "*")) {
          void refreshAssignableEventsSilently();
        }
      }
    },
    [fetchEventAdmins, fetchStudents, refreshAssignableEventsSilently]
  );

  useLiveUpdates(["students", "users", "events"], handleUsersLiveUpdate);

  const studentCounts = useMemo(() => getStudentStatusCounts(students), [students]);
  const filteredStudents = useMemo(
    () => filterStudents(students, studentStatus, searchTerm),
    [students, studentStatus, searchTerm]
  );
  const filteredEventAdmins = useMemo(
    () => filterEventAdmins(eventAdmins, searchTerm),
    [eventAdmins, searchTerm]
  );

  const updateStudentApprovalStatus = async (id, nextStatus, successText) => {
    try {
      const response = await fetch(apiUrl(`/api/students/${id}/status`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update student status.");
      }

      const updatedStudent = normalizeStudentRow(data.student);
      invalidateCacheTopics(["students"]);
      setStudents((prev) =>
        prev.map((student) => (student.id === id ? updatedStudent : student))
      );
      setSuccessMessage(successText);
    } catch (error) {
      alert(error.message || "Unable to update student status.");
    }
  };

  const handleApproveStudent = (id) => {
    void updateStudentApprovalStatus(id, "approved", "Student approved successfully.");
  };

  const handleRejectStudent = (id) => {
    const confirmReject = window.confirm(
      "Are you sure you want to reject this registration?"
    );
    if (!confirmReject) return;
    void updateStudentApprovalStatus(id, "rejected", "Student registration rejected.");
  };

  const handleDeleteStudent = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this student registration?"
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(apiUrl(`/api/students/${id}`), {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete student.");
      }

      invalidateCacheTopics(["students"]);
      setStudents((prev) => prev.filter((student) => student.id !== id));
      setSuccessMessage("Student deleted successfully.");
    } catch (error) {
      alert(error.message || "Unable to delete student.");
    }
  };

  const handleViewStudent = (student) => {
    setViewingStudent(student);
  };

  const handleUpdateStudent = (student) => {
    setModalError("");
    setEditingStudent(student);
    setStudentForm({
      studentId: student.studentId,
      lastName: student.lastName,
      firstName: student.firstName,
      middleName: student.middleName || "",
      suffix: student.suffix || "",
      email: student.email || "",
      department: student.department,
      major: student.major,
      yearLevel: student.yearLevel,
      status: student.rawStatus || "pending",
    });
  };

  const handleSaveStudentUpdate = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    setModalError("");

    try {
      const response = await fetch(apiUrl(`/api/students/${editingStudent.id}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentForm.studentId,
          lastname: studentForm.lastName,
          firstname: studentForm.firstName,
          middlename: studentForm.middleName,
          suffix: studentForm.suffix,
          email: studentForm.email,
          department: studentForm.department,
          major_program: studentForm.major,
          year_level: studentForm.yearLevel,
          status: studentForm.status,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update student.");
      }

      const updatedStudent = normalizeStudentRow(data.student);
      invalidateCacheTopics(["students"]);
      setStudents((prev) =>
        prev.map((item) => (item.id === updatedStudent.id ? updatedStudent : item))
      );
      setEditingStudent(null);
      setSuccessMessage("Student updated successfully.");
    } catch (error) {
      setModalError(error.message || "Unable to update student.");
    }
  };

  const toggleEventAdminStatus = async (admin) => {
    const nextStatus = admin.status === "active" ? "inactive" : "active";

    try {
      const response = await fetch(
        apiUrl(`/api/users/event-admins/${admin.id}/status`),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update Event Admin status.");
      }

      invalidateCacheTopics(["users"]);
      setEventAdmins((prev) =>
        prev.map((item) => (item.id === admin.id ? { ...item, ...data.eventAdmin } : item))
      );
      setSuccessMessage(
        `Event Admin ${nextStatus === "active" ? "activated" : "deactivated"} successfully.`
      );
    } catch (error) {
      alert(error.message || "Unable to update Event Admin status.");
    }
  };

  const handleAddEventAdmin = async (formData) => {
    try {
      const response = await fetch(apiUrl("/api/users/event-admins"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullname: formData.name,
          email: formData.email,
          organization: formData.organization,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to create Event Admin.");
      }

      setShowAddAdmin(false);
      invalidateCacheTopics(["users"]);
      setEventAdmins((currentAdmins) => [data.eventAdmin, ...currentAdmins]);
      setSuccessMessage("Event Admin added Successfully");
    } catch (error) {
      alert(error.message || "Unable to create Event Admin.");
    }
  };

  const handleViewEventAdmin = async (admin) => {
    try {
      const response = await fetch(apiUrl(`/api/users/event-admins/${admin.id}`));
      const data = await response.json();
      if (response.ok && data.eventAdmin) {
        setViewingAdmin(data.eventAdmin);
        return;
      }
    } catch (error) {
      console.error("View Event Admin error:", error);
    }
    setViewingAdmin(admin);
  };

  const handleUpdateEventAdmin = (admin) => {
    setModalError("");
    setEditingAdmin(admin);
    setAdminForm({
      fullname: admin.fullname || "",
      email: admin.email || "",
      organization: admin.organization || "",
    });
  };

  const handleSaveAdminUpdate = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setModalError("");

    try {
      const response = await fetch(
        apiUrl(`/api/users/event-admins/${editingAdmin.id}`),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(adminForm),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update Event Admin.");
      }

      invalidateCacheTopics(["users"]);
      setEventAdmins((prev) =>
        prev.map((item) => (item.id === editingAdmin.id ? { ...item, ...data.eventAdmin } : item))
      );
      setEditingAdmin(null);
      setSuccessMessage("Event Admin updated successfully.");
    } catch (error) {
      setModalError(error.message || "Unable to update Event Admin.");
    }
  };

  const handleOpenAssignEvents = async (admin) => {
    setModalError("");
    setAssigningAdmin(admin);

    try {
      const response = await fetch(apiUrl("/api/events"));
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load events.");
      }
      const eventsList = Array.isArray(data.events) ? data.events : [];
      setAllEvents(eventsList);
      setSelectedEventIds(
        eventsList
          .filter((event) => Number(event.event_admin_id) === Number(admin.id))
          .map((event) => event.id)
      );
    } catch (error) {
      setAllEvents([]);
      setModalError(error.message || "Unable to load events.");
    }
  };

  const handleSaveAssignedEvents = async (e) => {
    e.preventDefault();
    if (!assigningAdmin) return;
    setModalError("");

    try {
      const response = await fetch(
        apiUrl(`/api/users/event-admins/${assigningAdmin.id}/assign-events`),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventIds: selectedEventIds }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to assign events.");
      }

      setAssigningAdmin(null);
      setSuccessMessage("Events assigned successfully.");
      invalidateCacheTopics(["users", "events"]);
      await fetchEventAdmins({ silent: true });
    } catch (error) {
      setModalError(error.message || "Unable to assign events.");
    }
  };

  const handleDeleteEventAdmin = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this Event Admin?"
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(apiUrl(`/api/users/event-admins/${id}`), {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete Event Admin.");
      }

      invalidateCacheTopics(["users"]);
      setEventAdmins((currentAdmins) =>
        currentAdmins.filter((admin) => admin.id !== id)
      );
      setSuccessMessage(data.message || "Event Admin deleted successfully.");
    } catch (error) {
      alert(error.message || "Unable to delete Event Admin.");
    }
  };

  const handleChangeUserType = (nextType) => {
    setUserType(nextType);
    setSearchTerm("");
  };

  useEffect(() => {
    const highlight = location.state?.highlight;
    if (!highlight?.nonce || highlight.nonce === lastHighlightNonceRef.current) {
      return;
    }

    lastHighlightNonceRef.current = highlight.nonce;
    setUserType(highlight.userType || "Students");
    setStudentStatus(highlight.studentStatus || "Pending");
    setSearchTerm("");

    let resolvedIds = Array.isArray(highlight.ids)
      ? highlight.ids.map(Number).filter(Number.isFinite)
      : [];

    if (resolvedIds.length === 0 && highlight.kind === "pending-students") {
      resolvedIds = students
        .filter((student) => student.status === "Pending")
        .map((student) => Number(student.id));
    }

    if (highlightClearTimerRef.current) {
      clearTimeout(highlightClearTimerRef.current);
    }
    setHighlightedStudentIds(new Set(resolvedIds));
    highlightClearTimerRef.current = setTimeout(() => {
      setHighlightedStudentIds(new Set());
    }, 5000);
  }, [location.state, students]);

  useEffect(() => {
    const nonce = location.state?.highlight?.nonce;
    if (
      highlightedStudentIds.size === 0 ||
      isLoadingStudents ||
      scrolledHighlightNonceRef.current === nonce
    ) {
      return;
    }

    const match = filteredStudents.find((student) =>
      highlightedStudentIds.has(Number(student.id))
    );
    if (match) {
      scrolledHighlightNonceRef.current = nonce;
      requestAnimationFrame(() => {
        const row = document.querySelector(`[data-student-id="${match.id}"]`);
        row?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [highlightedStudentIds, filteredStudents, isLoadingStudents, location.state]);

  return {
    userType,
    handleChangeUserType,
    studentStatus,
    setStudentStatus,
    searchTerm,
    setSearchTerm,
    successMessage,
    setSuccessMessage,
    showAddAdmin,
    setShowAddAdmin,
    studentCounts,
    filteredStudents,
    highlightedStudentIds,
    isLoadingStudents,
    studentsError,
    viewingStudent,
    setViewingStudent,
    editingStudent,
    setEditingStudent,
    studentForm,
    setStudentForm,
    eventAdmins,
    filteredEventAdmins,
    isLoadingEventAdmins,
    eventAdminError,
    viewingAdmin,
    setViewingAdmin,
    editingAdmin,
    setEditingAdmin,
    adminForm,
    setAdminForm,
    assigningAdmin,
    setAssigningAdmin,
    allEvents,
    selectedEventIds,
    setSelectedEventIds,
    modalError,
    handleApproveStudent,
    handleRejectStudent,
    handleDeleteStudent,
    handleViewStudent,
    handleUpdateStudent,
    handleSaveStudentUpdate,
    toggleEventAdminStatus,
    handleAddEventAdmin,
    handleViewEventAdmin,
    handleUpdateEventAdmin,
    handleSaveAdminUpdate,
    handleOpenAssignEvents,
    handleSaveAssignedEvents,
    handleDeleteEventAdmin,
  };
}
