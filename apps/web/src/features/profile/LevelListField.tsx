import { useId, useRef, useState, type KeyboardEvent } from "react";
import { button, input } from "../../ui/styles.ts";

interface LevelOption<Level> {
  value: Level;
  label: string;
}

interface LevelItem<Level> {
  name: string;
  level: Level;
}

interface LevelListFieldProps<Level> {
  legend: string;
  nameLabel: string;
  namePlaceholder: string;
  addLabel: string;
  levels: LevelOption<Level>[];
  value: LevelItem<Level>[];
  error?: string;
  onChange: (items: LevelItem<Level>[]) => void;
}

const NO_LEVEL = "";

export function LevelListField<Level extends string | number>({
  legend,
  nameLabel,
  namePlaceholder,
  addLabel,
  levels,
  value,
  error,
  onChange,
}: LevelListFieldProps<Level>) {
  const [name, setName] = useState("");
  const [levelIndex, setLevelIndex] = useState(NO_LEVEL);
  const [incomplete, setIncomplete] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const nameId = `${baseId}-name`;
  const levelId = `${baseId}-level`;
  const messageId = `${baseId}-message`;

  const message = incomplete ? "Enter a name and choose a level." : error;

  const labelOf = (level: Level) =>
    levels.find((option) => option.value === level)?.label;

  const sameName = (item: LevelItem<Level>, other: string) =>
    item.name.toLowerCase() === other.toLowerCase();

  const add = () => {
    const trimmedName = name.trim();
    if (!trimmedName || levelIndex === NO_LEVEL) {
      setIncomplete(true);
      return;
    }

    const added = { name: trimmedName, level: levels[Number(levelIndex)].value };
    const alreadyListed = value.some((item) => sameName(item, trimmedName));

    onChange(
      alreadyListed
        ? value.map((item) => (sameName(item, trimmedName) ? added : item))
        : [...value, added],
    );
    setName("");
    setLevelIndex(NO_LEVEL);
    setIncomplete(false);
    nameInput.current?.focus();
  };

  const addOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      add();
    }
  };

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2.5 font-medium">{legend}</legend>

      <div className="grid items-end gap-3 sm:grid-cols-[1fr_9.5rem_auto]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={nameId} className="text-[15px] text-jc-text-muted">
            {nameLabel}
          </label>
          <input
            ref={nameInput}
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={addOnEnter}
            placeholder={namePlaceholder}
            aria-invalid={!!message || undefined}
            aria-describedby={message ? messageId : undefined}
            className={input.onSurface}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={levelId} className="text-[15px] text-jc-text-muted">
            Level
          </label>
          <select
            id={levelId}
            value={levelIndex}
            onChange={(event) => setLevelIndex(event.target.value)}
            aria-describedby={message ? messageId : undefined}
            className={input.onSurface}
          >
            <option value={NO_LEVEL}>Choose</option>
            {levels.map((option, index) => (
              <option key={option.label} value={index}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button type="button" onClick={add} className={button.secondary}>
          + {addLabel}
        </button>
      </div>

      {message && (
        <p id={messageId} className="text-[15px] text-jc-pink-soft">
          {message}
        </p>
      )}

      <ul className="flex flex-wrap gap-2 empty:hidden">
        {value.map((item) => (
          <li
            key={item.name}
            className="inline-flex items-center gap-0.5 rounded-full bg-jc-line py-0.5 pr-1 pl-3"
          >
            <span>
              {item.name}
              <span className="text-jc-text-body"> · {labelOf(item.level)}</span>
            </span>
            <button
              type="button"
              aria-label={`Remove ${item.name}`}
              onClick={() =>
                onChange(value.filter((existing) => existing.name !== item.name))
              }
              className="size-9 cursor-pointer rounded-full text-jc-text-muted hover:text-jc-text"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
