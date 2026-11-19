import { FluidBackground } from '../fluid';
import './ModalBackdrop.css';

// show the blurred, darkened liquid behind every modal;
// purely visual: the modal itself handles closing on an outside click;
// low resolution is enough, because the layer is heavily blurred anyway
export default function ModalBackdrop() {
  return (
    <div className="modal-backdrop" aria-hidden="true">
      <FluidBackground className="modal-backdrop__fluid absolute inset-0" curtain={0.55} resolution={1 / 12} />
    </div>
  );
}