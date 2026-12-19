export const MINIMUM_STUDENT_AGE = 16;

export function calculateAgeFromDob(
  dateOfBirthIso: string,
  referenceDate: Date = new Date(),
): number {
  const parts = dateOfBirthIso.split("-");
  if (parts.length !== 3) {
    throw new Error("Invalid date of birth format; expected YYYY-MM-DD.");
  }

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error("Invalid date of birth components.");
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }

  return age;
}

export function isEligibleStudentAge(
  dateOfBirthIso: string,
  referenceDate: Date = new Date(),
): boolean {
  return calculateAgeFromDob(dateOfBirthIso, referenceDate) >= MINIMUM_STUDENT_AGE;
}
