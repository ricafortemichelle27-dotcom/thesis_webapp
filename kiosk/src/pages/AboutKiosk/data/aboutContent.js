export const KEY_FEATURES = [
  {
    iconClass: "fa-solid fa-user-plus",
    title: "Student Registration",
    description:
      "Allows students to register their required information for use with the kiosk system.",
  },
  {
    iconClass: "fa-solid fa-fingerprint",
    title: "Biometric Enrollment",
    description:
      "Registers fingerprint data that can be used to identify students during supported kiosk operations.",
  },
  {
    iconClass: "fa-solid fa-clipboard-check",
    title: "Attendance Monitoring",
    description:
      "Records student check-in and check-out during authorized school events using biometric identification.",
  },
  {
    iconClass: "fa-solid fa-user-check",
    title: "Event Eligibility",
    description:
      "Helps determine whether a registered student is eligible to attend a particular event based on the event requirements.",
  },
  {
    iconClass: "fa-regular fa-calendar-check",
    title: "Event Information",
    description:
      "Displays current and upcoming school events through the kiosk interface.",
  },
  {
    iconClass: "fa-solid fa-certificate",
    title: "Certificate Generation",
    description:
      "Automatically generates a certificate for eligible students who successfully complete the required event attendance.",
  },
];

export const HOW_KIOSK_WORKS_STEPS = [
  {
    number: 1,
    title: "Register",
    description:
      "The student enters the required information and enrolls a fingerprint in the system.",
  },
  {
    number: 2,
    title: "View Events",
    description:
      "Students can view available, current, and upcoming school events through the kiosk.",
  },
  {
    number: 3,
    title: "Scan Fingerprint",
    description:
      "The registered student scans a fingerprint during an event for biometric identification.",
  },
  {
    number: 4,
    title: "Verify Eligibility",
    description:
      "The system verifies whether the identified student is eligible for the selected event.",
  },
  {
    number: 5,
    title: "Record Attendance",
    description:
      "The kiosk records the student's check-in and check-out information for the event.",
  },
  {
    number: 6,
    title: "Event Completion & Certificate Generation",
    description:
      "After the required attendance is completed, the system verifies the student's attendance and generates the corresponding event certificate.",
  },
];
