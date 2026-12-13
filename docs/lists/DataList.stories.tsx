import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge, Button, SearchBox } from "@fluentui/react-components";
import { PeopleTeamRegular } from "@fluentui/react-icons";
import {
  DataList,
  DataListLink,
  DataListName,
  DataListRow,
  ListSearch,
  Pagination,
  type DataListColumn,
} from "@siiway/ui-react";
import { useState } from "react";
import { useText } from "../helpers";
import descriptionMd from "./DataListDescription.md?raw";

type Story = StoryObj<typeof DataList>;

const OWNERS = ["Ada", "Grace", "Linus", "Margaret", "Ken", "Barbara"];
const NAMES = ["Platform", "Design", "Docs", "Infra", "Data", "Web"];

interface Team {
  id: string;
  name: string;
  owner: string;
  members: number;
  owned: boolean;
}

/** More than one page holds, so the pagination below has somewhere to go. */
const TEAMS: Team[] = Array.from({ length: 87 }, (_, i) => {
  const name = NAMES[i % NAMES.length];
  return {
    id: `${name?.toLowerCase()}${i + 1}`,
    name: `${name} ${i + 1}`,
    owner: OWNERS[i % OWNERS.length] ?? "",
    members: 2 + ((i * 7) % 30),
    owned: i === 0,
  };
});

export const Default: Story = {
  args: { linked: true },
  render: function Default(args) {
    const t = useText();
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(25);
    const columns: DataListColumn[] = [
      { label: t("Name", "名称"), width: "minmax(0, 2fr)" },
      { label: t("Owner", "所有者"), width: "minmax(0, 1fr)", secondary: true },
      { label: t("Members", "成员"), width: "96px", end: true },
    ];
    const found = TEAMS.filter((team) =>
      team.name.toLowerCase().includes(query.trim().toLowerCase()),
    );
    const pageCount = Math.max(1, Math.ceil(found.length / size));
    const current = Math.min(page, pageCount);
    const shown = found.slice((current - 1) * size, current * size);
    return (
      <>
        <SearchBox
          value={query}
          onChange={(_, d) => {
            setQuery(d.value);
            setPage(1);
          }}
          placeholder={t("Search teams", "搜索团队")}
          aria-label={t("Search teams", "搜索团队")}
        />
        <DataList {...args} columns={columns}>
          {shown.map((team) => (
            <DataListRow
              key={team.id}
              to={`/teams/${team.id}`}
              cells={[
                <DataListName
                  key="name"
                  icon={<PeopleTeamRegular />}
                  name={team.name}
                  badges={team.owned && <Badge appearance="tint">{t("Owner", "所有者")}</Badge>}
                  sub={team.id}
                />,
                team.owner,
                String(team.members),
              ]}
            />
          ))}
        </DataList>
        <Pagination
          page={current}
          total={found.length}
          pageSize={size}
          onChange={setPage}
          onPageSizeChange={setSize}
        />
      </>
    );
  },
};

export const Search = () => {
  const t = useText();
  const [query, setQuery] = useState("");
  const columns: DataListColumn[] = [
    { label: t("Name", "名称"), width: "minmax(0, 1fr)" },
    { label: t("Members", "成员"), width: "96px", end: true },
  ];
  const shown = TEAMS.filter((team) =>
    team.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <ListSearch value={query} onChange={setQuery} placeholder={t("Search teams", "搜索团队")}>
        <Button>{t("New team", "新建团队")}</Button>
      </ListSearch>
      <DataList columns={columns} linked>
        {shown.map((team) => (
          <DataListRow
            key={team.id}
            to={`/teams/${team.id}`}
            cells={[team.name, String(team.members)]}
          />
        ))}
      </DataList>
    </>
  );
};

Search.parameters = {
  docs: {
    description: {
      story:
        "`ListSearch` goes above the list, with buttons or filters beside it as `children`. Type to filter the teams.",
    },
  },
};

export const Selection = () => {
  const t = useText();
  const [selected, setSelected] = useState("design");
  const columns: DataListColumn[] = [
    { label: t("Name", "名称"), width: "minmax(0, 2fr)" },
    { label: t("Owner", "所有者"), width: "minmax(0, 1fr)" },
  ];
  return (
    <DataList columns={columns}>
      {TEAMS.map((team) => (
        <DataListRow
          key={team.id}
          onClick={() => setSelected(team.id)}
          selected={selected === team.id}
          cells={[
            <DataListName key="name" icon={<PeopleTeamRegular />} name={team.name} />,
            <DataListLink key="owner" to={`/users/${team.owner.toLowerCase()}`}>
              {team.owner}
            </DataListLink>,
          ]}
        />
      ))}
    </DataList>
  );
};

Selection.parameters = {
  docs: {
    description: {
      story:
        "Click a row to select it: the rows take `onClick` and `selected` instead of `to`. The owner's name is a `DataListLink`, a link of its own inside the row.",
    },
  },
};

const meta = {
  title: "Lists and data/DataList",
  component: DataList,
  subcomponents: { DataListRow, DataListName, DataListLink, ListSearch, Pagination },
  argTypes: {
    columns: { control: false },
    head: { control: false },
    children: { control: false },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof DataList>;
export default meta;
