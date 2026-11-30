import { useId, useState } from "react";

interface NotesFieldProps {
  initialNotes: string;
  onSave: (notes: string) => void;
}

export function NotesField({ initialNotes, onSave }: NotesFieldProps) {
  const [notes, setNotes] = useState(initialNotes);
  const notesId = useId();

  return (
    <section className="flex flex-col gap-2">
      <label htmlFor={notesId} className="text-[21px] font-bold">
        Notes
      </label>
      <textarea
        id={notesId}
        rows={4}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        onBlur={() => {
          if (notes !== initialNotes) {
            onSave(notes);
          }
        }}
        className="input-on-page resize-y py-3.5 leading-normal"
      />
    </section>
  );
}
