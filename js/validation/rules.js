// The same limits and wording as the API, so people see a problem before anything is sent.
// The API checks everything again.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// bcrypt reads only the first 72 bytes of a password.
const MAX_PASSWORD_BYTES = 72;

function email(value) {
  const address = value.trim();
  if (!address) return 'Enter your email address.';
  if (address.length > 254) return 'That email address is too long.';
  if (!EMAIL.test(address)) return 'Enter a valid email address.';
  return undefined;
}

function newPassword(value) {
  if (value.length < 8) return 'Use at least 8 characters.';
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) return 'That password is too long.';
  return undefined;
}

function fullName(value) {
  const name = value.trim();
  if (!name) return 'Enter your name.';
  if (name.length > 100) return 'Names can be at most 100 characters.';
  return undefined;
}

function place(value) {
  const name = value.trim();
  if (!name) return 'Enter a place name.';
  if (name.length < 2) return 'Place names need at least 2 characters.';
  if (name.length > 80) return 'Place names can be at most 80 characters.';
  return undefined;
}

function optionalPlace(value) {
  return value.trim() ? place(value) : undefined;
}

function fare(value) {
  if (!value.trim() || Number.isNaN(Number(value))) return 'Enter the fare as a number.';
  if (Number(value) < 0.01) return 'The fare must be more than 0.';
  if (Number(value) > 9999.99) return 'That fare is too high.';
  return undefined;
}

function travelTime(value) {
  if (!value.trim() || Number.isNaN(Number(value))) return 'Enter the travel time in minutes.';
  if (!Number.isInteger(Number(value))) return 'Enter the travel time in whole minutes.';
  if (Number(value) < 1) return 'The travel time must be at least 1 minute.';
  if (Number(value) > 300) return 'The travel time can be at most 300 minutes.';
  return undefined;
}

function peakNote(value) {
  const note = value.trim();
  if (!note) return 'Describe the delays at peak hours.';
  if (note.length > 500) return 'Peak-hour notes can be at most 500 characters.';
  return undefined;
}

function delayMinutes(value) {
  if (!value.trim()) return undefined;
  if (!Number.isInteger(Number(value))) return 'Enter the delay in whole minutes.';
  if (Number(value) < 0) return 'The delay cannot be negative.';
  if (Number(value) > 240) return 'The delay can be at most 240 minutes.';
  return undefined;
}

export const loginRules = {
  email,
  password: (value) => (value ? undefined : 'Enter your password.'),
};

export const registerRules = {
  fullName, email, password: newPassword, homeArea: optionalPlace, workArea: optionalPlace,
};

export const profileRules = { fullName, homeArea: optionalPlace, workArea: optionalPlace };

export const routeRules = {
  origin: place,
  destination: place,
  mode: (value) => (value ? undefined : 'Choose tro-tro, shared taxi or bus.'),
  fareGhs: fare,
  travelMinutes: travelTime,
  peakNote,
};

export const reportRules = {
  type: (value) => (value ? undefined : 'Choose traffic, queue, delay or clear.'),
  delayMinutes,
  note: (value) => (value.trim().length > 280 ? 'Notes can be at most 280 characters.' : undefined),
};

export const flagRules = {
  reason(value) {
    const reason = value.trim();
    if (!reason) return 'Say why this report is inaccurate.';
    if (reason.length > 280) return 'Reasons can be at most 280 characters.';
    return undefined;
  },
};

export const guideEntryRules = {
  title(value) {
    const title = value.trim();
    if (!title) return 'Enter a title.';
    if (title.length > 120) return 'Titles can be at most 120 characters.';
    return undefined;
  },
  categorySlug: (value) => (value ? undefined : 'Choose a category.'),
  body(value) {
    const advice = value.trim();
    if (!advice) return 'Write the advice.';
    if (advice.length > 5000) return 'Advice can be at most 5000 characters.';
    return undefined;
  },
};
