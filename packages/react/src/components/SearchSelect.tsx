import { Button, Combobox, Option, OptionGroup, Spinner, tokens } from "@fluentui/react-components";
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
  /** Optional group heading for this option. */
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
  /** Called after typing pauses (300 ms), on Enter, or when cleared. */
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
  /** Shows a clear button when there is a selection or query. Defaults to `true`. */
  clearable?: boolean;
  /** Control width, or `"content"` to size from the label, query, and selection. */
  width?: CSSProperties["width"] | "content";
  /** Upper bound on control width. Defaults to `"100%"`. */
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
  const [filterQuery, setFilterQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [limit, setLimit] = useState(80);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composing = useRef(false);
  const queryRef = useRef("");
  const notified = useRef("");
  const onQueryRef = useRef(onQuery);
  const [cachedLabels, setCachedLabels] = useState<ReadonlyMap<string, string>>(() => new Map());
  useEffect(() => {
    onQueryRef.current = onQuery;
  }, [onQuery]);
  useEffect(() => {
    if (autoOpen) input.current?.focus();
  }, [autoOpen]);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  const names = useMemo(() => new Map(options.map((o) => [o.value, o.label])), [options]);
  const labelOf = (id: string) => names.get(id) ?? cachedLabels.get(id) ?? id;
  const matches = useMemo(() => {
    if (remote || !filterQuery.trim()) return options;
    const terms = filterQuery.trim().toLowerCase().split(/\s+/);
    return options.filter((o) => {
      const text = [o.label, o.value, o.group ?? "", ...(o.keywords ?? [])].join(" ").toLowerCase();
      return terms.every((term) => text.includes(term));
    });
  }, [options, filterQuery, remote]);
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
  const cancelFilter = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  const commitFilter = (next: string) => {
    cancelFilter();
    setFilterQuery(next);
    setLimit(80);
    if (next !== notified.current) {
      notified.current = next;
      onQueryRef.current?.(next);
    }
  };
  function search(next: string) {
    queryRef.current = next;
    setQuery(next);
    cancelFilter();
    if (!next) commitFilter(next);
    else timer.current = setTimeout(() => commitFilter(next), 300);
  }
  const selected = value[0] ?? "";
  const selectedLabels = value.map(labelOf);
  const status =
    error ||
    (loading ? strings.loading : !matches.length ? (filterQuery.trim() ? noMatch : empty) : "");
  const contentWidth = width === "content";
  const showClear = clearable && (value.length > 0 || query.length > 0);
  return (
    <div style={{ width: contentWidth ? "max-content" : width, maxWidth, minWidth: 0 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: tokens.spacingHorizontalXS,
          minWidth: 0,
          maxWidth: "100%",
        }}
      >
        <div style={{ display: "grid", flex: "1 1 auto", minWidth: 0, maxWidth: "100%" }}>
          {contentWidth && (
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
              {[label, query, ...selectedLabels].join("\n")}
            </span>
          )}
          <Combobox
            ref={input}
            defaultOpen={autoOpen}
            positioning={
              contentWidth
                ? {
                    autoSize: "height",
                    matchTargetSize: undefined,
                    overflowBoundaryPadding: 16,
                  }
                : { overflowBoundaryPadding: 16 }
            }
            style={{ gridArea: "1 / 1", width: "100%", minWidth: 0, maxWidth: "100%" }}
            input={{
              size: 1,
              style: { minWidth: 0, width: "100%", textOverflow: "ellipsis" },
              onCompositionStart: () => {
                composing.current = true;
                cancelFilter();
              },
              onCompositionEnd: (e) => {
                composing.current = false;
                search(e.currentTarget.value);
              },
            }}
            aria-label={label}
            placeholder={label}
            disabled={disabled}
            multiselect={multiple}
            selectedOptions={value}
            value={editing || multiple ? query : selected ? labelOf(selected) : ""}
            onFocus={(e) => {
              if (!multiple && !editing && selected) e.currentTarget.select();
            }}
            onBlur={() => {
              composing.current = false;
              setEditing(false);
              search("");
            }}
            onChange={(e) => {
              setEditing(true);
              const next = e.target.value;
              if (composing.current || (e.nativeEvent as InputEvent).isComposing) {
                queryRef.current = next;
                setQuery(next);
                cancelFilter();
                return;
              }
              search(next);
            }}
            onKeyDownCapture={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) {
                e.stopPropagation();
                return;
              }
              if (e.key === "End") setLimit(matches.length);
              if (e.key === "Enter" && queryRef.current !== filterQuery) {
                e.preventDefault();
                e.stopPropagation();
                commitFilter(queryRef.current);
              }
            }}
            listbox={{
              style: {
                minWidth: 0,
                width: contentWidth ? "max-content" : undefined,
                maxWidth: contentWidth ? "calc(100vw - 32px)" : undefined,
                overflowX: "hidden",
              },
              onScroll: (e) => {
                const node = e.currentTarget;
                if (node.scrollTop + node.clientHeight >= node.scrollHeight - 100)
                  setLimit((n) => n + 80);
              },
            }}
            onOptionSelect={(_, data) => {
              const nextLabels = new Map<string, string>();
              for (const id of data.selectedOptions) {
                const text = names.get(id) ?? cachedLabels.get(id);
                if (text !== undefined) nextLabels.set(id, text);
              }
              setCachedLabels(nextLabels);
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
        {showClear && (
          <Button
            type="button"
            appearance="subtle"
            disabled={disabled}
            style={{ flexShrink: 0 }}
            onMouseDown={(e) => e.preventDefault()}
            aria-label={strings.clear}
            icon={<DismissRegular />}
            onClick={() => {
              input.current?.focus();
              search("");
              onChange([]);
            }}
          />
        )}
      </div>
      {multiple && value.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: tokens.spacingHorizontalXS,
            marginTop: tokens.spacingVerticalXS,
          }}
        >
          {value.map((id) => (
            <Button
              type="button"
              key={id}
              disabled={disabled}
              icon={<DismissRegular />}
              style={{ minWidth: 0, maxWidth: "100%", overflowWrap: "anywhere" }}
              aria-label={`${strings.clear}: ${labelOf(id)}`}
              onClick={() => {
                input.current?.focus();
                onChange(value.filter((v) => v !== id));
              }}
            >
              {labelOf(id)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
