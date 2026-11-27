// Shared by the registration form and POST /api/training/registrations.

export const EXPERIENCE_OPTIONS = [
  { value: "none", label: "No, I’m completely new to it" },
  {
    value: "some",
    label: "A little. I’ve tried tools like n8n, Zapier or Make",
  },
  { value: "experienced", label: "Yes, I’ve built working automations" },
];

export const LIMITS = {
  name: 200,
  email: 200,
  country: 100,
  tools: 300,
  goal: 1000,
};

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const phonePattern = /^[+()\d\s.\-]{7,40}$/;
const text = (value) => (typeof value === "string" ? value.trim() : "");

// Returns { registration } ready to store, or { error } with a message for the student.
export function parseRegistration(data) {
  if (!data || typeof data !== "object")
    return { error: "Invalid registration." };
  const name = text(data.name);
  const email = text(data.email).toLowerCase();
  const phone = text(data.phone);
  const country = text(data.country);
  const experience = text(data.experience);
  const tools = experience === "none" ? "" : text(data.tools);
  const goal = text(data.goal);

  if (!name || !email || !phone || !country)
    return {
      error: "Please enter your name, email, WhatsApp number and country.",
    };
  if (
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    country.length > LIMITS.country ||
    tools.length > LIMITS.tools ||
    goal.length > LIMITS.goal
  )
    return { error: "One of your answers is too long. Please shorten it." };
  if (!emailPattern.test(email))
    return { error: "Please check your email address." };
  if (!phonePattern.test(phone))
    return { error: "Please check your WhatsApp number." };
  if (!EXPERIENCE_OPTIONS.some((option) => option.value === experience))
    return { error: "Please tell us if you have learned automation before." };

  return {
    registration: {
      name,
      email,
      phone,
      country,
      automation_experience: experience,
      tools_used: tools,
      goal,
    },
  };
}
