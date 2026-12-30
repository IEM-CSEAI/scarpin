type Milestone = {
  id: string;
  name: string;
  description: string;
  dates?: { start: string; end?: string };
  art?: string;
  status?: string;
};

export const getMilestones = (
  registrationOpen: boolean,
): readonly Milestone[] => [
  {
    id: "registration",
    name: "Registration Opens",
    description: registrationOpen
      ? "Register for InnoFusion 4.0 through the event’s registration partner."
      : "The registration opening and partner link will be announced here.",
    status: registrationOpen ? "Open" : "Starting soon",
    art: "time0.webp",
  },
  {
    id: "idea-submission",
    name: "Idea Submission",
    description:
      "Form a team of up to four, choose a challenge from the catalogue, and submit your idea on the InnoFusion portal.",
    dates: { start: "2027-04-03", end: "2027-05-15" },
  },
  {
    id: "registration-closes",
    name: "Registration Closes",
    description: "The registration deadline will be announced.",
  },
  {
    id: "idea-submission-results",
    name: "Idea Submission Results",
    description:
      "Teams selected for the final in-person hackathon are announced.",
    dates: { start: "2027-06-27" },
    art: "time2.webp",
  },
  {
    id: "hackathon",
    name: "In-Person Hackathon",
    description:
      "Spend 30 hours building and testing a prototype at UEM Kolkata, then present your project to the judges.",
    art: "time1.webp",
  },
];

// Each row meets the next at the same tangent and crosses its marker at 50%.
export function timelineCurve(width: number, height: number) {
  const x = (point: number) => (point / 60) * width;
  const y = (point: number) => (point / 100) * height;
  return `M${x(30)} 0 C${x(52)} ${y(18)} ${x(52)} ${y(32)} ${x(30)} ${y(50)} C${x(8)} ${y(68)} ${x(8)} ${y(82)} ${x(30)} ${height}`;
}
