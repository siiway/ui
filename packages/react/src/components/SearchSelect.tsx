import { Button, Combobox, Option, OptionGroup, Spinner } from "@fluentui/react-components";
import { DismissRegular } from "@fluentui/react-icons";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useUiStrings } from "../provider/context.js";

export interface SearchChoice {
  /** Stable identifier. */
  value: string;
  /** Accessible display name. */
  label: string;
  /** Additional searchable fields. */
  keywords?: string[];
  /** Prevent selecting this option. */
  disabled?: boolean;
  group?: string;
}

export interface SearchSelectProps {
  /** Accessible field name. */
  label: string;
  /** Current candidates, optionally supplied asynchronously. */
  options: SearchChoice[];
  /** Selected identifiers, including any no longer in the list. */
  value: string[];
  /** Receives the complete replacement selection. */
  onChange: (value: string[]) => void;
  /** Allow multiple choices. */
  multiple?: boolean;
  /** Receives search input immediately. */
  onQuery?: (query: string) => void;
  /** Trust externally filtered results. */
  remote?: boolean;
  /** Render richer option content. */
  renderOption?: (option: SearchChoice) => ReactNode;
  /** Loading candidates. */
  loading?: boolean;
  /** Translated error. */
  error?: string;
  /** Message for an empty source. */
  empty: string;
  /** Message for an unsuccessful search. */
  noMatch: string;
  /** Disable interaction. */
  disabled?: boolean;
  /** Focus and expand the choices when mounted. */
  autoOpen?: boolean;
  clearable?: boolean;
  width?: CSSProperties["width"] | "content";
  maxWidth?: CSSProperties["maxWidth"];
}

export function SearchSelect({
  label,
  options,
  value,
  onChange,
  multiple = false,
  onQuery,
  remote,
  renderOption,
  loading,
  error,
  empty,
  noMatch,
  disabled,
  autoOpen,
  clearable = true,
  width = "100%",
  maxWidth = "100%",
}: SearchSelectProps) {
  const strings = useUiStrings();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [limit, setLimit] = useState(80);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoOpen) input.current?.focus();
  }, [autoOpen]);
  const names = useMemo(() => new Map(options.map((o) => [o.value, o.label])), [options]);
  const matches = useMemo(() => {
    if (remote || !query.trim()) return options;
    const terms = query.trim().toLowerCase().split(/\s+/);
    return options.filter((o) => {
      const text = [o.label, o.value, o.group ?? "", ...(o.keywords ?? [])].join(" ").toLowerCase();
      return terms.every((term) => text.includes(term));
    });
  }, [options, query, remote]);
  const groups = useMemo(() => {
    const grouped = new Map<string, SearchChoice[]>();
    for (const option of matches.slice(0, limit)) {
      const group = option.group ?? "";
      const choices = grouped.get(group) ?? [];
      choices.push(option);
      grouped.set(group, choices);
    }
    return grouped;
  }, [matches, limit]);
  function renderChoice(option: SearchChoice) {
    return (
      <Option
        key={option.value}
        value={option.value}
        text={option.label}
        disabled={option.disabled}
        style={{ minWidth: 0, overflowWrap: "anywhere" }}
      >
        {renderOption?.(option) ?? option.label}
      </Option>
    );
  }
  function search(next: string) {
    setQuery(next);
    setLimit(80);
    onQuery?.(next);
  }
  const selected = value[0] ?? "";
  const status =
    error || (loading ? strings.loading : !matches.length ? (query.trim() ? noMatch : empty) : "");
  return (
    <div style={{ width: width === "content" ? "max-content" : width, maxWidth, minWidth: 0 }}>
      <div style={{ display: "grid", minWidth: 0, maxWidth: "100%" }}>
        {width === "content" && (
          <span
            aria-hidden
            style={{
              gridArea: "1 / 1",
              visibility: "hidden",
              whiteSpace: "pre",
              paddingInline: 38,
              font: "inherit",
              height: 0,
              overflow: "hidden",
            }}
          >
            {[label, query, ...options.map((option) => option.label)].join("\n")}
          </span>
        )}
        <Combobox
          ref={input}
          defaultOpen={autoOpen}
          style={{ gridArea: "1 / 1", width: "100%", minWidth: 0, maxWidth: "100%" }}
          input={{ style: { minWidth: 0, width: "100%", textOverflow: "ellipsis" } }}
          aria-label={label}
          placeholder={label}
          disabled={disabled}
          multiselect={multiple}
          selectedOptions={value}
          value={editing || multiple ? query : (names.get(selected) ?? selected)}
          onFocus={() => setEditing(true)}
          onBlur={() => {
            setEditing(false);
            if (query) search("");
          }}
          onChange={(e) => {
            setEditing(true);
            search(e.target.value);
          }}
          onKeyDownCapture={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) e.stopPropagation();
            else if (e.key === "End") setLimit(matches.length);
          }}
          listbox={{
            style: { minWidth: 0, maxWidth: "calc(100vw - 32px)", overflowX: "hidden" },
            onScroll: (e) => {
              const node = e.currentTarget;
              if (node.scrollTop + node.clientHeight >= node.scrollHeight - 100)
                setLimit((n) => n + 80);
            },
          }}
          onOptionSelect={(_, data) => {
            onChange(data.selectedOptions);
            search("");
            setEditing(multiple);
          }}
        >
          {status ? (
            <Option disabled text={status}>
              {loading && !error ? <Spinner size="tiny" label={status} /> : status}
            </Option>
          ) : (
            Array.from(groups, ([group, choices]) =>
              group ? (
                <OptionGroup key={group} label={group}>
                  {choices.map(renderChoice)}
                </OptionGroup>
              ) : (
                choices.map(renderChoice)
              ),
            )
          )}
        </Combobox>
      </div>
      {multiple &&
        value.map((id) => (
          <Button
            type="button"
            key={id}
            disabled={disabled}
            icon={<DismissRegular />}
            style={{ minWidth: 0, maxWidth: "100%", overflowWrap: "anywhere" }}
            aria-label={`${strings.clear}: ${names.get(id) ?? id}`}
            onClick={() => {
              input.current?.focus();
              onChange(value.filter((v) => v !== id));
            }}
          >
            {names.get(id) ?? id}
          </Button>
        ))}
      <Button
        type="button"
        appearance="subtle"
        disabled={disabled}
        style={{ display: clearable && (value.length || query) ? "inline-flex" : "none" }}
        onMouseDown={(e) => e.preventDefault()}
        aria-label={strings.clear}
        icon={<DismissRegular />}
        onClick={() => {
          input.current?.focus();
          search("");
          onChange([]);
        }}
      />
    </div>
  );
}
