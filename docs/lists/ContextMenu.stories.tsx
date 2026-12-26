import {
  Button,
  Checkbox,
  Input,
  Menu,
  MenuDivider,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  tokens,
} from "@fluentui/react-components";
import { DeleteRegular, EditRegular, MoreHorizontalRegular } from "@fluentui/react-icons";
import { UiProvider } from "@siiway/ui-react";
import type { Meta } from "@storybook/react-vite";
import { useId, useRef, useState, type MouseEvent, type KeyboardEvent } from "react";
import { useText } from "../helpers";
import description from "./ContextMenuDescription.md?raw";

type Anchor = {
  row: number;
  origin: HTMLElement;
  target: HTMLElement | { contextElement: HTMLElement; getBoundingClientRect: () => DOMRect };
};

function Example({
  count = 3,
  interactive = false,
  disabled = false,
  nested = false,
  edge = false,
}: {
  count?: number;
  interactive?: boolean;
  disabled?: boolean;
  nested?: boolean;
  edge?: boolean;
}) {
  const t = useText();
  const [rows, setRows] = useState(() => Array.from({ length: count }, (_, i) => i + 1));
  const [active, setActive] = useState<Anchor | null>(null);
  const [message, setMessage] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const name = (row: number) => `${t("Project", "项目")} ${row}`;
  const more = (row: number) => `${t("Actions", "操作")}: ${name(row)}`;
  function invoke(event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>, row: number) {
    if (
      event.defaultPrevented ||
      !(event.target instanceof HTMLElement || event.target instanceof SVGElement)
    )
      return;
    if (
      event.target.closest(
        "input,textarea,select,a,[contenteditable]:not([contenteditable=false]),[data-native]",
      )
    )
      return;
    const keyboard = "key" in event;
    if (
      keyboard &&
      (event.nativeEvent.isComposing ||
        !(event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")))
    )
      return;
    const selection = event.currentTarget.ownerDocument.getSelection();
    if (!keyboard && selection?.toString() && event.currentTarget.contains(selection.anchorNode))
      return;
    event.preventDefault();
    event.stopPropagation();
    const origin = event.target.closest<HTMLElement>("button") ?? event.currentTarget;
    const rect = keyboard ? null : new DOMRect(event.clientX, event.clientY, 0, 0);
    setActive({
      row,
      origin,
      target: rect ? { contextElement: origin, getBoundingClientRect: () => rect } : origin,
    });
  }
  function close() {
    setActive(null);
    if (!active) return;
    const origin = active.origin;
    requestAnimationFrame(() => {
      const doc = origin.ownerDocument;
      if (
        doc.activeElement !== doc.body &&
        !doc.activeElement?.closest("[role=menu]") &&
        doc.activeElement !== origin
      )
        return;
      const target = origin.isConnected ? origin : list.current;
      target?.focus({ preventScroll: true });
    });
  }
  return (
    <div style={{ maxWidth: edge ? "100%" : 520, marginInlineStart: edge ? "auto" : 0 }}>
      <div
        role="list"
        onScroll={close}
        aria-label={t("Projects", "项目")}
        tabIndex={-1}
        ref={list}
        style={{
          maxHeight: 230,
          overflow: "auto",
          border: `1px solid ${tokens.colorNeutralStroke2}`,
          borderRadius: tokens.borderRadiusMedium,
        }}
      >
        {rows.map((row) => {
          const available = !disabled || row !== 2;
          const expanded = active?.row === row;
          return (
            <div
              key={row}
              role="listitem"
              tabIndex={0}
              aria-label={name(row)}
              draggable
              onDragStart={close}
              onContextMenu={available ? (e) => invoke(e, row) : undefined}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  e.currentTarget.click();
                  return;
                }
                if (available) invoke(e, row);
              }}
              onClick={(e) => {
                if (!(e.target as Element).closest("button,input,a,label,[data-native]"))
                  setMessage(`${t("Opened", "已打开")}: ${name(row)}`);
              }}
              style={{
                display: "flex",
                gap: 8,
                padding: 8,
                alignItems: "center",
                flexWrap: "wrap",
                backgroundColor: expanded
                  ? tokens.colorNeutralBackground1Selected
                  : tokens.colorNeutralBackground1,
              }}
            >
              {interactive && <Checkbox aria-label={name(row)} />}
              <span style={{ flex: "1 1 auto" }}>{name(row)}</span>
              {interactive && (
                <>
                  <a href="#example" data-native>
                    {t("Link", "链接")}
                  </a>
                  <Input
                    data-native
                    aria-label={t("Note", "备注")}
                    placeholder={t("Note", "备注")}
                  />
                </>
              )}
              <Button
                type="button"
                appearance="subtle"
                disabled={!available}
                aria-label={more(row)}
                aria-haspopup="menu"
                aria-expanded={expanded}
                aria-controls={expanded ? menuId : undefined}
                icon={<MoreHorizontalRegular />}
                onClick={(e) => {
                  e.stopPropagation();
                  const origin = e.currentTarget;
                  setActive({ row, origin, target: origin });
                }}
              />
            </div>
          );
        })}
      </div>
      {active && (
        <Menu
          key={active.row}
          open
          closeOnScroll
          positioning={{ target: active.target, position: "below", align: "start" }}
          onOpenChange={(_, data) => {
            if (!data.open) close();
          }}
        >
          <MenuPopover style={{ boxShadow: tokens.shadow16 }}>
            <MenuList id={menuId} aria-labelledby={undefined} aria-label={more(active.row)}>
              <MenuItem
                icon={<EditRegular />}
                secondaryContent="F2"
                disabled={disabled}
                onClick={() => setMessage(`${t("Rename", "重命名")}: ${name(active.row)}`)}
              >
                {t("Rename", "重命名")}
              </MenuItem>
              {nested && (
                <Menu>
                  <MenuTrigger disableButtonEnhancement>
                    <MenuItem>{t("Move", "移动")}</MenuItem>
                  </MenuTrigger>
                  <MenuPopover>
                    <MenuList>
                      <MenuItem onClick={() => setMessage(name(active.row))}>
                        {t("Archive", "归档")}
                      </MenuItem>
                    </MenuList>
                  </MenuPopover>
                </Menu>
              )}
              <MenuDivider />
              <MenuItem
                icon={<DeleteRegular />}
                style={{ color: tokens.colorStatusDangerForeground1 }}
                onClick={() => {
                  setRows((old) => old.filter((r) => r !== active.row));
                  close();
                }}
              >
                {t("Remove", "移除")}
              </MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      )}
      <div role="status">{message}</div>
    </div>
  );
}
export const Default = () => <Example count={1} />;
export const DualTrigger = () => <Example />;
DualTrigger.parameters = {
  docs: {
    description: { story: "Right-click a row or click its ellipsis. Both open the same actions." },
  },
};
export const Keyboard = () => <Example />;
Keyboard.parameters = {
  docs: {
    description: {
      story: "Tab to a row, press Shift+F10 or ContextMenu, then use arrows, Enter and Escape.",
    },
  },
};
export const InteractiveRow = () => <Example interactive />;
InteractiveRow.parameters = {
  docs: {
    description: {
      story: "Links, inputs, text selection and drag gestures keep their native interactions.",
    },
  },
};
export const DisabledActions = () => <Example disabled />;
DisabledActions.parameters = {
  docs: { description: { story: "Rename is disabled. The second row has no custom menu." } },
};
export const DestructiveAction = () => <Example count={2} />;
DestructiveAction.parameters = {
  docs: { description: { story: "Remove a row to return focus to the list." } },
};
export const NestedMenu = () => <Example nested />;
NestedMenu.parameters = {
  docs: {
    description: { story: "Open Move with the arrow key and close its submenu with Escape." },
  },
};
export const ScrollContainer = () => <Example count={12} />;
ScrollContainer.parameters = {
  docs: { description: { story: "Scrolling the list dismisses the floating menu." } },
};
export const ViewportEdges = () => <Example edge />;
ViewportEdges.parameters = {
  docs: {
    description: {
      story: "Try a pointer near a viewport edge. Fluent handles collision positioning.",
    },
  },
};
export const ManyRows = () => <Example count={100} />;
ManyRows.parameters = {
  docs: { description: { story: "A hundred targets share one active menu." } },
};
export const DarkMode = () => (
  <UiProvider scheme="dark">
    <Example />
  </UiProvider>
);
DarkMode.parameters = {
  docs: { description: { story: "The menu inherits its provider theme through the portal." } },
};
export const RTL = () => (
  <UiProvider dir="rtl">
    <Example nested />
  </UiProvider>
);
RTL.parameters = {
  docs: { description: { story: "Logical start alignment and submenu navigation follow RTL." } },
};
export default {
  title: "Lists and data/ContextMenu",
  parameters: { docs: { hideArgsTable: true, description: { component: description } } },
} satisfies Meta;
