// show the subject names on screen
//
// the default subjects are stored in English on the server, and only their DISPLAYED
// name follows the language: subject.<name> in the dictionaries; subjects the user
// typed in themselves are shown exactly as written
export const DEFAULT_SUBJECTS = ['Mathematics', 'Computer Science', 'Statistics'];

// translate these too: "Thesis" was a default subject earlier, older accounts may still have it
const TRANSLATED_SUBJECTS = [...DEFAULT_SUBJECTS, 'Thesis'];

// use this when the user has no subjects at all; stored in English like the defaults
export const GENERAL_SUBJECT = 'General';

// give the name to show for a stored subject name
export function subjectName(name, t) {
  if (name === GENERAL_SUBJECT) return t('focus.general');
  if (!TRANSLATED_SUBJECTS.includes(name)) return name;
  return t(`subject.${name}`);
}

// tell whether `typed` is already on the list, by stored or by displayed name ("Matematika" = "Mathematics")
export function hasSubject(subjects, typed, t) {
  const wanted = typed.trim().toLowerCase();
  return subjects.some(s => s.toLowerCase() === wanted || subjectName(s, t).toLowerCase() === wanted);
}