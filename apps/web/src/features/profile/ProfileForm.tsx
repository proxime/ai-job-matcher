import { zodResolver } from "@hookform/resolvers/zod";
import {
  LanguageLevel,
  Profile,
  skillLevelNames,
  type ContractType,
} from "@jm/shared";
import clsx from "clsx";
import { useId } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Field } from "../../ui/Field.tsx";
import { fieldAria } from "../../ui/field-aria.ts";
import { button, input } from "../../ui/styles.ts";
import { LevelListField } from "./LevelListField.tsx";

const contractTypes: {
  value: ContractType;
  label: string;
  minimumField: "minRatePlnPerHour" | "minSalaryPlnPerMonth";
  minimumLabel: string;
}[] = [
  {
    value: "B2B",
    label: "B2B contract",
    minimumField: "minRatePlnPerHour",
    minimumLabel: "Minimum rate (PLN/h, net)",
  },
  {
    value: "UoP",
    label: "Employment contract (UoP)",
    minimumField: "minSalaryPlnPerMonth",
    minimumLabel: "Minimum salary (PLN/month, gross)",
  },
];

const skillLevels = skillLevelNames.map((label, index) => ({
  value: index + 1,
  label,
}));

const languageLevels = LanguageLevel.options.map((level) => ({
  value: level,
  label: level,
}));

const checkboxRow = "flex min-h-11 cursor-pointer items-center gap-3";
const checkbox = "size-5 accent-jc-pink";

const emptyProfile = {
  headline: "",
  skills: [],
  languages: [],
  preferences: { remoteOnly: false, contract: [] },
};

const toOptionalNumber = (value: string) =>
  value === "" ? undefined : Number(value);

interface ProfileFormProps {
  profile: Profile | null;
  saving: boolean;
  onSave: (profile: Profile) => void;
}

export function ProfileForm({ profile, saving, onSave }: ProfileFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Profile>({
    resolver: zodResolver(Profile),
    defaultValues: profile ?? emptyProfile,
  });
  const acceptedContracts = useWatch({ control, name: "preferences.contract" });
  const baseId = useId();
  const headlineId = `${baseId}-headline`;
  const yearsId = `${baseId}-years`;
  const contractErrorId = `${baseId}-contract-error`;
  const contractError = errors.preferences?.contract?.message;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSave)}
      className="flex flex-col gap-5.5 rounded-jc-lg bg-jc-surface p-7"
    >
      <Field
        label="Headline"
        htmlFor={headlineId}
        error={errors.headline?.message}
      >
        <input
          id={headlineId}
          className={input.onSurface}
          {...fieldAria(headlineId, { error: !!errors.headline })}
          {...register("headline")}
        />
      </Field>

      <div className="sm:max-w-1/2 sm:pr-2">
        <Field
          label="Years of experience"
          htmlFor={yearsId}
          error={errors.yearsOfExperience?.message}
        >
          <input
            id={yearsId}
            type="number"
            className={input.onSurface}
            {...fieldAria(yearsId, { error: !!errors.yearsOfExperience })}
            {...register("yearsOfExperience", { valueAsNumber: true })}
          />
        </Field>
      </div>

      <Controller
        name="skills"
        control={control}
        render={({ field, fieldState }) => (
          <LevelListField
            legend="Skills"
            nameLabel="Skill name"
            namePlaceholder="e.g. React, TypeScript"
            addLabel="Add skill"
            levels={skillLevels}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        name="languages"
        control={control}
        render={({ field, fieldState }) => (
          <LevelListField
            legend="Languages"
            nameLabel="Language"
            namePlaceholder="e.g. English, German"
            addLabel="Add language"
            levels={languageLevels}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />

      <fieldset
        className="flex flex-col"
        aria-describedby={contractError ? contractErrorId : undefined}
      >
        <legend className="mb-2.5 font-medium">Preferences</legend>
        <label className={checkboxRow}>
          <input
            type="checkbox"
            className={checkbox}
            {...register("preferences.remoteOnly")}
          />
          Remote only
        </label>

        {contractTypes.map(({ value, label, minimumField, minimumLabel }) => {
          const minimumId = `${baseId}-${minimumField}`;
          const minimumError = errors[minimumField]?.message;

          return (
            <div key={value}>
              <label className={checkboxRow}>
                <input
                  type="checkbox"
                  value={value}
                  className={checkbox}
                  {...register("preferences.contract")}
                />
                {label}
              </label>

              {acceptedContracts.includes(value) && (
                <div className="mt-1 mb-3 ml-8 sm:max-w-70">
                  <Field
                    label={minimumLabel}
                    htmlFor={minimumId}
                    error={minimumError}
                  >
                    <input
                      id={minimumId}
                      type="number"
                      className={input.onSurface}
                      {...fieldAria(minimumId, { error: !!minimumError })}
                      {...register(minimumField, {
                        setValueAs: toOptionalNumber,
                        shouldUnregister: true,
                      })}
                    />
                  </Field>
                </div>
              )}
            </div>
          );
        })}

        {contractError && (
          <p id={contractErrorId} className="text-[15px] text-jc-pink-soft">
            {contractError}
          </p>
        )}
      </fieldset>

      <button
        type="submit"
        disabled={saving}
        className={clsx(button.primary, "self-start")}
      >
        Save and continue
      </button>
    </form>
  );
}
