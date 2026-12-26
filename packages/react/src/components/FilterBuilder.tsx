import { Button, Input, makeStyles, tokens } from "@fluentui/react-components";
import { DismissRegular, FilterAddRegular, FilterDismissRegular } from "@fluentui/react-icons";
import { useRef, useState } from "react";
import { useUiStrings } from "../provider/context.js";
import { SearchSelect, type SearchChoice } from "./SearchSelect.js";

export type FilterOperator =
  | "eq"
  | "ne"
  | "contains"
  | "notContains"
  | "prefix"
  | "wildcard"
  | "in"
  | "notIn"
  | "any"
  | "all"
  | "none"
  | "lt"
  | "lte"
  | "gt"
  | "gte"
  | "before"
  | "after"
  | "between"
  | "empty"
  | "notEmpty";
export interface FilterCondition {
  /** Field identifier. */
  field: string;
  /** Predicate applied to this field. */
  operator: FilterOperator;
  /** Values in selection or range order. */
  values: string[];
}
export interface FilterField {
  /** Stable identifier. */
  id: string;
  /** Translated field name. */
  label: string;
  /** Determines available operators and input. */
  type: "text" | "number" | "time" | "boolean" | "choice" | "set";
  /** Current candidates for choice or set fields. */
  options?: SearchChoice[];
  /** Initial operator, if supported. */
  defaultOperator?: FilterOperator;
  /** Exact list of operators offered for this field, overriding type defaults. */
  operators?: FilterOperator[];
  /** Operators excluded from this field. */
  disabledOperators?: FilterOperator[];
  /** Whether `empty` and `notEmpty` are offered for this field, overriding the builder default. */
  allowEmpty?: boolean;
}
export interface FilterBuilderProps {
  /** Searchable fields in display order. */
  fields: FilterField[];
  /** Applied conditions, combined with AND. */
  value: FilterCondition[];
  /** Receives complete conditions only. */
  onChange: (next: FilterCondition[]) => void;
  /** Operators excluded across all fields. */
  disabledOperators?: FilterOperator[];
  /** Offers or hides `empty` and `notEmpty` for fields without a per-field override. */
  allowEmpty?: boolean;
}
const operators: Record<FilterField["type"], FilterOperator[]> = {
  text: ["contains", "notContains", "prefix", "wildcard", "eq", "ne"],
  number: ["eq", "ne", "lt", "lte", "gt", "gte"],
  time: ["between", "before", "after"],
  boolean: ["eq", "ne"],
  choice: ["eq", "ne", "in", "notIn"],
  set: ["any", "all", "none"],
};
function allowed(
  field: FilterField,
  disabled: FilterOperator[] = [],
  allowEmpty?: boolean,
): FilterOperator[] {
  const defaults: FilterOperator[] =
    field.type === "boolean" && field.defaultOperator !== "ne"
      ? ["eq"]
      : [...operators[field.type]];
  if (field.allowEmpty ?? allowEmpty ?? field.type === "set") defaults.push("empty", "notEmpty");
  return (field.operators ?? defaults).filter(
    (op) =>
      (operators[field.type].includes(op) || unary(op)) &&
      !disabled.includes(op) &&
      !field.disabledOperators?.includes(op),
  );
}
function unary(op: FilterOperator) {
  return op === "empty" || op === "notEmpty";
}
function multi(op: FilterOperator) {
  return ["in", "notIn", "any", "all", "none"].includes(op);
}
export function validFilter(fields: FilterField[], condition: FilterCondition): boolean {
  const field = fields.find((f) => f.id === condition.field);
  const { operator: op, values: v } = condition;
  if (!field || (!operators[field.type].includes(op) && !unary(op)) || !Array.isArray(v))
    return false;
  if (unary(op)) return v.length === 0;
  if (
    !v.length ||
    !v.every((s) => typeof s === "string" && s.trim()) ||
    (!multi(op) && v.length !== (op === "between" ? 2 : 1))
  )
    return false;
  if (field.type === "number") return Number.isFinite(Number(v[0]));
  if (field.type === "time")
    return (
      v.every((s) => Number.isFinite(Date.parse(s))) &&
      (op !== "between" || Date.parse(v[0] ?? "") <= Date.parse(v[1] ?? ""))
    );
  return field.type !== "boolean" || v[0] === "true" || v[0] === "false";
}
const useStyles = makeStyles({
  row: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
    alignItems: "center",
    minWidth: 0,
    maxWidth: "100%",
  },
  chip: {
    display: "inline-flex",
    alignItems: "center",
    maxWidth: "100%",
    minWidth: 0,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  edit: {
    minWidth: 0,
    paddingInline: tokens.spacingHorizontalS,
    gap: tokens.spacingHorizontalXS,
    flexWrap: "wrap",
    overflowWrap: "anywhere",
  },
  editor: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
    alignItems: "center",
    flex: "1 1 20rem",
    minWidth: 0,
    maxWidth: "100%",
  },
  operator: {
    color: tokens.colorNeutralForeground3,
    fontWeight: tokens.fontWeightRegular,
    fontSize: tokens.fontSizeBase200,
  },
  operand: {
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusSmall,
    paddingInline: tokens.spacingHorizontalXS,
  },
  remove: { flexShrink: 0, minWidth: "26px", width: "26px", padding: 0 },
});
export function FilterBuilder({
  fields,
  value,
  onChange,
  disabledOperators = [],
  allowEmpty,
}: FilterBuilderProps) {
  const t = useUiStrings();
  const styles = useStyles();
  const [edit, setEdit] = useState<{ index: number; draft: FilterCondition } | null>(null);
  const [step, setStep] = useState<"idle" | "field" | "operator" | "value">("field");
  const draftRef = useRef<FilterCondition | null>(null);
  const draft = edit?.draft;
  const latestDraft = () => draftRef.current ?? draft;
  const field = fields.find((f) => f.id === draft?.field);
  const choices = (f: FilterField) =>
    f.type === "boolean"
      ? [
          { label: t.filter.yes, value: "true" },
          { label: t.filter.no, value: "false" },
        ]
      : (f.options ?? []);
  const search = {
    empty: t.filter.emptyList,
    noMatch: t.filter.noMatch,
    clearable: false,
    width: "content" as const,
    maxWidth: "min(28rem, 100%)",
  };
  const available = (f: FilterField) => allowed(f, disabledOperators, allowEmpty);
  const operatorLabel = (op: FilterOperator) => t.filter.ops[op];
  function apply(next: FilterCondition) {
    if (!edit || !validFilter(fields, next)) return;
    const result = value.slice();
    result.splice(edit.index, 1, next);
    draftRef.current = null;
    setEdit(null);
    onChange(result);
  }
  function change(next: FilterCondition, immediate = false) {
    if (!edit) return;
    draftRef.current = next;
    if (immediate && validFilter(fields, next)) apply(next);
    else setEdit({ ...edit, draft: next });
  }
  function selectField(id: string) {
    const f = fields.find((item) => item.id === id);
    const ops = f ? available(f) : [];
    if (f) setStep(f.type === "boolean" && ops.length === 1 ? "value" : "operator");
    const op =
      f?.defaultOperator && ops.includes(f.defaultOperator) ? f.defaultOperator : (ops[0] ?? "eq");
    change({ field: id, operator: op, values: [] }, unary(op) && ops.length === 1);
  }
  return (
    <div className={styles.row}>
      {value.map((condition, i) => {
        if (edit?.index === i) return null;
        const f = fields.find((item) => item.id === condition.field);
        const name = f?.label ?? condition.field;
        const operator =
          f?.type === "boolean" && condition.operator === "eq"
            ? ":"
            : operatorLabel(condition.operator);
        const labels = condition.values.map((v) =>
          f ? (choices(f).find((o) => o.value === v)?.label ?? v) : v,
        );
        const description = [name, operator, labels.join(", ")].join(" ").trim();
        return (
          <div className={styles.chip} key={i}>
            <Button
              appearance="subtle"
              className={styles.edit}
              aria-label={description}
              type="button"
              onClick={() => {
                setStep("idle");
                draftRef.current = condition;
                setEdit({ index: i, draft: condition });
              }}
            >
              <span className={styles.operand}>{name}</span>
              <span className={styles.operator}>{operator}</span>
              {labels.map((label, index) => (
                <span key={index} className={styles.operand}>
                  {label}
                </span>
              ))}
            </Button>
            <Button
              type="button"
              className={styles.remove}
              appearance="subtle"
              aria-label={`${t.clear}: ${description}`}
              icon={<DismissRegular />}
              onClick={() => {
                draftRef.current = null;
                setEdit(null);
                onChange(value.filter((_, j) => j !== i));
              }}
            />
          </div>
        );
      })}
      {edit && draft ? (
        <div className={styles.editor} key={edit.index}>
          <SearchSelect
            {...search}
            label={t.filter.field}
            autoOpen={step === "field"}
            options={fields
              .filter((f) => available(f).length > 0)
              .map((f) => ({ label: f.label, value: f.id }))}
            value={field ? [field.id] : []}
            onChange={(v) => selectField(v[0] ?? "")}
          />
          {field && (
            <>
              {(field.type !== "boolean" ||
                draft.operator !== "eq" ||
                available(field).length > 1) && (
                <SearchSelect
                  {...search}
                  label={t.filter.operator}
                  key={field.id}
                  autoOpen={step === "operator"}
                  options={Array.from(new Set([...available(field), draft.operator])).map((op) => ({
                    label: operatorLabel(op),
                    value: op,
                  }))}
                  value={[draft.operator]}
                  onChange={(v) => {
                    const current = latestDraft();
                    if (!current) return;
                    const op = available(field).find((o) => o === v[0]);
                    if (op && !unary(op)) setStep("value");
                    if (op)
                      change(
                        {
                          ...current,
                          operator: op,
                          values: unary(op)
                            ? []
                            : op === "between"
                              ? current.values.slice(0, 2)
                              : multi(op)
                                ? current.values
                                : current.values.slice(0, 1),
                        },
                        unary(op),
                      );
                  }}
                />
              )}
              {!unary(draft.operator) &&
                (["choice", "boolean", "set"].includes(field.type) ? (
                  <SearchSelect
                    {...search}
                    label={t.filter.value}
                    key={`${field.id}:${draft.operator}:${step}`}
                    autoOpen={step === "value"}
                    options={choices(field)}
                    multiple={multi(draft.operator)}
                    value={draft.values}
                    onChange={(values) => {
                      const current = latestDraft();
                      if (current) change({ ...current, values }, !multi(current.operator));
                    }}
                  />
                ) : (
                  Array.from({ length: draft.operator === "between" ? 2 : 1 }, (_, i) => (
                    <Input
                      style={{
                        flex: field.type === "time" ? "1 1 16rem" : "1 1 8rem",
                        maxWidth: "100%",
                        minWidth: 0,
                      }}
                      key={`${field.id}:${draft.operator}:${i}:${step}`}
                      autoFocus={(step === "value" || step === "idle") && i === 0}
                      aria-label={
                        draft.operator === "between"
                          ? i
                            ? t.filter.end
                            : t.filter.start
                          : t.filter.value
                      }
                      type={
                        field.type === "time"
                          ? "datetime-local"
                          : field.type === "number"
                            ? "number"
                            : "text"
                      }
                      value={draft.values[i] ?? ""}
                      onChange={(_, data) => {
                        const current = latestDraft();
                        if (!current) return;
                        const values = Array.from(
                          { length: current.operator === "between" ? 2 : 1 },
                          (_, j) => (j === i ? data.value : (current.values[j] ?? "")),
                        );
                        change({ ...current, values });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                          e.preventDefault();
                          const current = latestDraft();
                          if (current) apply(current);
                        }
                      }}
                    />
                  ))
                ))}
              <Button
                type="button"
                disabled={!validFilter(fields, draft)}
                onClick={() => {
                  const current = latestDraft();
                  if (current) apply(current);
                }}
              >
                {t.filter.apply}
              </Button>
            </>
          )}
          <Button
            type="button"
            onClick={() => {
              draftRef.current = null;
              setEdit(null);
            }}
          >
            {t.cancel}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          icon={<FilterAddRegular />}
          onClick={() => {
            const next = { field: "", operator: "eq" as const, values: [] };
            draftRef.current = next;
            setStep("field");
            setEdit({ index: value.length, draft: next });
          }}
        >
          {t.filter.add}
        </Button>
      )}
      {value.length > 0 && (
        <Button
          type="button"
          appearance="subtle"
          icon={<FilterDismissRegular />}
          onClick={() => {
            draftRef.current = null;
            setEdit(null);
            onChange([]);
          }}
        >
          {t.filter.clearAll}
        </Button>
      )}
    </div>
  );
}
