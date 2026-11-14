import type { ReactNode, RefObject } from "react";
import styles from "./Dialog.module.css";
import controls from "../../styles/Controls.module.css";

interface Props {
  title: string;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onClose: () => void;
  children: ReactNode;
}

export function DialogView({ title, dialogRef, onClose, children }: Props) {
  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={title}
      onCancel={onClose}
    >
      <div className={styles.heading}>
        <h2>{title}</h2>
        <button
          type="button"
          className={controls.button}
          onClick={onClose}
          aria-label="닫기"
        >
          닫기 ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
