// Shared pagination bar: the item count, the rows per page, first / previous /
// next / last as chevrons, the current and total page count, and jump-to-page.
// Hidden while every row fits on the first page.

import { Button, Input, Text, makeStyles, tokens } from "@fluentui/react-components";
import {
  ArrowEnterLeftRegular,
  ChevronDoubleLeft16Regular,
  ChevronDoubleRight16Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
} from "@fluentui/react-icons";
import { useState } from "react";
import { useUiStrings } from "../provider/context.js";
import { SettingsFooter } from "./Settings.js";
import { Select } from "./Select.js";
import { usePageClamp } from "../hooks/usePageClamp.js";

const useStyles = makeStyles({
  pager: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
    flexWrap: "wrap",
    // Directly under the list it pages, not pinned to the window bottom
    // where it ends up far from a short list.
    paddingTop: "12px",
  },
  label: {
    color: tokens.colorNeutralForeground3,
    fontVariantNumeric: "tabular-nums",
  },
  // Back to the height Fluent gives the small Input beside it.
  sizeSelect: { minHeight: "24px", height: "24px" },
  jump: { width: "64px" },
});

export interface PaginationProps {
  /** The page shown, from 1. */
  page: number;
  /** Rows across all pages. */
  total: number;
  /** Rows per page. */
  pageSize: number;
  /** Enables range information, first / last and page size selection. */
  onPageSizeChange?: (size: number) => void;
  /** Page sizes offered alongside the current size. */
  pageSizes?: number[];
  /** Shows the total or current item range summary. Defaults to `true`. */
  showSummary?: boolean;
  /** Shows the per-page selector when `onPageSizeChange` is provided. Defaults to `true`. */
  showPageSize?: boolean;
  /** Shows the first- and last-page buttons. Defaults to `Boolean(onPageSizeChange)`. */
  showFirstLast?: boolean;
  /** Shows the jump-to-page input and button. Defaults to `true`. */
  showJump?: boolean;
  /** Hides the bar when all items fit on the first page. Defaults to `true`. */
  hideOnSinglePage?: boolean;
  /** Called with the page to show. */
  onChange: (page: number) => void;
  /** Disables Previous and Next while a fetch is in flight. */
  disabled?: boolean;
  /** Sit in a `SettingsFooter`, for a list inside a settings card. */
  footer?: boolean;
}

/** First / previous / next / last as chevron buttons (labelled for screen
 *  readers), the page as "2 / 5", the range and total, the rows per page, and
 *  a box to jump to a page. Hidden while every row fits on the first page. */
export function Pagination({
  page: requested,
  total,
  pageSize,
  onChange,
  disabled,
  footer,
  onPageSizeChange,
  pageSizes = [10, 25, 50, 100],
  showSummary = true,
  showPageSize = true,
  showFirstLast = !!onPageSizeChange,
  showJump = true,
  hideOnSinglePage = true,
}: PaginationProps) {
  const styles = useStyles();
  const strings = useUiStrings();
  const [jump, setJump] = useState("");
  const size = Math.max(1, pageSize);
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = onPageSizeChange ? Math.min(pageCount, Math.max(1, requested)) : requested;
  usePageClamp(requested, onPageSizeChange && !disabled ? total : undefined, size, onChange);

  const goToPage = () => {
    const trimmed = jump.trim();
    const n = Number(trimmed);
    if (!disabled && trimmed !== "" && Number.isInteger(n)) {
      onChange(Math.min(pageCount, Math.max(1, n)));
      setJump("");
    }
  };

  // A list that shrank under a later page (e.g. after deleting its last row)
  // keeps the controls, so Previous still leads back to the rows.
  if (hideOnSinglePage && pageCount <= 1 && page <= 1) return null;
  const summary = onPageSizeChange
    ? strings.pageRange(
        total ? (page - 1) * size + 1 : 0,
        Math.min(total, page * size),
        total,
        page,
        pageCount,
      )
    : strings.totalItems(total);

  const bar = (
    <div className={styles.pager}>
      {showSummary && (
        <Text size={200} className={styles.label}>
          {summary
            .split(/(\d+)/)
            .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
        </Text>
      )}
      {onPageSizeChange && showPageSize && (
        <>
          <Text size={200} className={styles.label}>
            {strings.perPage}
          </Text>
          <Select
            aria-label={strings.perPage}
            className={styles.sizeSelect}
            style={{ width: "auto" }}
            size="small"
            disabled={disabled}
            value={String(size)}
            onChange={(_, d) => {
              setJump("");
              onPageSizeChange(Number(d.value));
              onChange(1);
            }}
          >
            {Array.from(new Set([...pageSizes, size]))
              .filter((n) => Number.isInteger(n) && n > 0)
              .sort((a, b) => a - b)
              .map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
          </Select>
        </>
      )}
      {showFirstLast && (
        <Button
          size="small"
          appearance="subtle"
          disabled={disabled || page <= 1}
          onClick={() => onChange(1)}
          aria-label={strings.firstPage}
          title={strings.firstPage}
          icon={<ChevronDoubleLeft16Regular />}
        />
      )}
      <Button
        size="small"
        appearance="subtle"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label={strings.previous}
        title={strings.previous}
        icon={<ChevronLeft16Regular />}
      />
      <Text size={200} className={styles.label}>
        {strings.pageOf(page, pageCount)}
      </Text>
      <Button
        size="small"
        appearance="subtle"
        disabled={disabled || page >= pageCount}
        onClick={() => onChange(page + 1)}
        aria-label={strings.next}
        title={strings.next}
        icon={<ChevronRight16Regular />}
      />
      {showFirstLast && (
        <Button
          size="small"
          appearance="subtle"
          disabled={disabled || page >= pageCount}
          onClick={() => onChange(pageCount)}
          aria-label={strings.lastPage}
          title={strings.lastPage}
          icon={<ChevronDoubleRight16Regular />}
        />
      )}
      {showJump && (
        <>
          <Input
            disabled={disabled}
            className={styles.jump}
            size="small"
            type="number"
            min={1}
            max={pageCount}
            value={jump}
            onChange={(_, d) => setJump(d.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                goToPage();
              }
            }}
            placeholder={strings.pageNumber}
            aria-label={strings.goToPage}
          />
          <Button
            type="button"
            disabled={disabled}
            size="small"
            appearance="subtle"
            onClick={goToPage}
            icon={<ArrowEnterLeftRegular />}
            aria-label={strings.go}
            title={strings.go}
          />
        </>
      )}
    </div>
  );
  return footer ? <SettingsFooter>{bar}</SettingsFooter> : bar;
}
