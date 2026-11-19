// share the inline styles that several pages use, so every page looks the same

// style a choice pill: solid surface, the selected one gets a lime outline and text;
// the font weight is the same in both states, so selecting never changes the width
export const pillStyle = isSelected => ({
  background: 'var(--card)',
  borderColor: isSelected ? 'var(--lime)' : 'var(--line)',
  color: isSelected ? 'var(--lime)' : 'var(--muted)',
  fontWeight: 500,
});

// style the red button of an action that cannot be undone (delete)
export const dangerButtonStyle = { background: 'var(--danger)', color: '#1a0a0a' };
