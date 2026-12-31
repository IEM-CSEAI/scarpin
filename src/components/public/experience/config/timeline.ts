type Milestone = {
  id: string;
  name: string;
  description: string;
  art?: string;
  status: string;
};

export const getMilestones = (
  registrationOpen: boolean,
): readonly Milestone[] => [
  {
    id: "registration",
    name: "Registration Opens",
    description: registrationOpen
      ? "Register for InnoFusion 4.0 through the event’s registration partner."
      : "The registration date and partner link will be revealed soon.",
    status: registrationOpen ? "Open" : "Starting soon",
    art: "time0.webp",
  },
  {
    id: "idea-submission",
    name: "Idea Submission",
    description:
      "Form a team of up to four, choose a challenge from the catalogue, and submit your idea on the InnoFusion portal.",
    status: "Dates will be revealed soon.",
  },
  {
    id: "registration-closes",
    name: "Registration Closes",
    description: "Complete your registration before the deadline.",
    status: "Dates will be revealed soon.",
  },
  {
    id: "idea-submission-results",
    name: "Idea Submission Results",
    description:
      "Teams selected for the final in-person hackathon are announced.",
    status: "Dates will be revealed soon.",
    art: "time2.webp",
  },
  {
    id: "hackathon",
    name: "In-Person Hackathon",
    description:
      "Spend 30 hours building and testing a prototype at UEM Kolkata, then present your project to the judges.",
    status: "Dates will be revealed soon.",
    art: "time1.webp",
  },
];

// Each row meets the next at the same tangent and crosses its marker at 50%.
export function timelineCurve(width: number, height: number) {
  const x = (point: number) => (point / 60) * width;
  const y = (point: number) => (point / 100) * height;
  return `M${x(30)} 0 C${x(52)} ${y(18)} ${x(52)} ${y(32)} ${x(30)} ${y(50)} C${x(8)} ${y(68)} ${x(8)} ${y(82)} ${x(30)} ${height}`;
}
