// show the usual asterisk after the label of a required field (in the label's own colour);
// optional fields get none, and screen readers learn it from aria-required on the input
export default function RequiredMark() {
  return (
    <span aria-hidden="true">
      {' '}*
    </span>
  );
}