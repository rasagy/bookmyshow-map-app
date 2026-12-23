import { useRef, type MouseEvent } from 'react'
import './AboutDialog.css'

/** Info button for the header, plus the "not an official app" modal it opens. */
export default function AboutDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const close = () => dialogRef.current?.close()

  // The dialog has no padding of its own, so a click on it is a click on the backdrop
  const closeOnBackdrop = (e: MouseEvent) => {
    if (e.target === dialogRef.current) close()
  }

  return (
    <>
      <button
        type="button"
        className="about-button"
        aria-label="About this concept"
        aria-haspopup="dialog"
        title="About this concept"
        onClick={() => dialogRef.current?.showModal()}
      >
        <span aria-hidden="true">i</span>
      </button>

      <dialog
        ref={dialogRef}
        className="about-dialog"
        aria-labelledby="about-title"
        onClick={closeOnBackdrop}
      >
        <div className="about-body">
          <h2 id="about-title">About this concept</h2>
          <p>
            This is a self-initiated classroom demo that explores the potential of map design in
            user interfaces.
          </p>
          <p>
            <strong>It is not an official BookMyShow app</strong>, and it uses dummy data only.
          </p>
          <p>
            Created by Rasagy Sharma as part of the Cartography module for Information Design
            students at NID.
          </p>
          <button type="button" className="about-close" onClick={close}>
            Got it
          </button>
        </div>
      </dialog>
    </>
  )
}
